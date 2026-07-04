-- ============================================================
-- Portfolio RAG — Schéma SQL complet
-- PostgreSQL 16 + pgvector
-- ============================================================

-- Extension pgvector (obligatoire en premier)
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pg_trgm;  -- pour la recherche full-text

-- ============================================================
-- ENUM TYPES
-- ============================================================

CREATE TYPE project_status AS ENUM ('live', 'wip', 'archived');
CREATE TYPE skill_category AS ENUM ('frontend', 'backend', 'database', 'devops', 'other');
CREATE TYPE timeline_type  AS ENUM ('experience', 'education', 'achievement');

-- ============================================================
-- TABLE : projects
-- ============================================================

CREATE TABLE projects (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug         VARCHAR(200) NOT NULL UNIQUE,
    title        VARCHAR(300) NOT NULL,
    tagline      VARCHAR(500),
    description  TEXT,                    -- résumé court (cards)
    content      TEXT,                    -- MDX brut complet
    status       project_status NOT NULL DEFAULT 'wip',
    cover_url    VARCHAR(500),
    github_url   VARCHAR(500),
    demo_url     VARCHAR(500),
    tags         TEXT[]         NOT NULL DEFAULT '{}',
    stack        JSONB          NOT NULL DEFAULT '[]',
    -- stack format : [{"name":"FastAPI","category":"backend","icon":"..."}]
    created_at   TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

-- Index pour les recherches courantes
CREATE INDEX idx_projects_slug      ON projects (slug);
CREATE INDEX idx_projects_status    ON projects (status);
CREATE INDEX idx_projects_tags      ON projects USING GIN (tags);
CREATE INDEX idx_projects_stack     ON projects USING GIN (stack);
CREATE INDEX idx_projects_search    ON projects USING GIN (
    to_tsvector('french', coalesce(title,'') || ' ' ||
                           coalesce(description,'') || ' ' ||
                           coalesce(tagline,''))
);
CREATE INDEX idx_projects_updated   ON projects (updated_at DESC);

-- Trigger auto updated_at
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_projects_updated_at
    BEFORE UPDATE ON projects
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ============================================================
-- TABLE : project_chunks  (cœur du RAG)
-- ============================================================

CREATE TABLE project_chunks (
    id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id    UUID NOT NULL
                  REFERENCES projects(id) ON DELETE CASCADE,
    chunk_index   INTEGER NOT NULL,          -- ordre dans le doc
    chunk_text    TEXT    NOT NULL,
    embedding     vector(1536),              -- text-embedding-3-small
    metadata_     JSONB   NOT NULL DEFAULT '{}',
    -- metadata_ format :
    -- { "section": "intro"|"heading_text",
    --   "heading": "H2 text ou null",
    --   "char_count": 342,
    --   "project_title": "...",
    --   "project_slug": "..." }
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (project_id, chunk_index)
);

-- Index HNSW pour la recherche vectorielle (cosine similarity)
-- HNSW = plus rapide que IVFFlat pour les petits datasets (<1M vecteurs)
CREATE INDEX idx_chunks_embedding_hnsw
    ON project_chunks
    USING hnsw (embedding vector_cosine_ops)
    WITH (m = 16, ef_construction = 64);
-- m=16 : voisins par nœud (16 = bon compromis vitesse/précision)
-- ef_construction=64 : qualité de construction de l'index

-- Index GIN sur les metadata pour les filtres
CREATE INDEX idx_chunks_metadata    ON project_chunks USING GIN (metadata_);
CREATE INDEX idx_chunks_project_id  ON project_chunks (project_id);

-- ============================================================
-- TABLE : project_images
-- ============================================================

CREATE TABLE project_images (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id  UUID NOT NULL
                REFERENCES projects(id) ON DELETE CASCADE,
    url         VARCHAR(500) NOT NULL,
    s3_key      VARCHAR(500),               -- clé S3 pour la suppression
    alt         VARCHAR(300),
    caption     VARCHAR(500),
    sort_order  INTEGER NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_images_project_id  ON project_images (project_id, sort_order);

-- ============================================================
-- TABLE : skills
-- ============================================================

CREATE TABLE skills (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name        VARCHAR(100) NOT NULL,
    category    skill_category NOT NULL,
    level       SMALLINT NOT NULL DEFAULT 3
                CHECK (level BETWEEN 1 AND 5),
    icon        VARCHAR(100),               -- nom icône Tabler
    years       SMALLINT,                   -- années d'expérience
    sort_order  INTEGER NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_skills_category ON skills (category, sort_order);

-- ============================================================
-- TABLE : chat_logs
-- ============================================================

CREATE TABLE chat_logs (
    id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id       VARCHAR(100) NOT NULL,
    query            TEXT NOT NULL,
    response         TEXT,
    chunks_used      TEXT[]  DEFAULT '{}',  -- slugs des projets utilisés
    response_time_ms INTEGER,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_chat_logs_session    ON chat_logs (session_id, created_at DESC);
CREATE INDEX idx_chat_logs_created    ON chat_logs (created_at DESC);
CREATE INDEX idx_chat_logs_chunks     ON chat_logs USING GIN (chunks_used);

-- Index pour les top queries (GROUP BY query)
CREATE INDEX idx_chat_logs_query_hash ON chat_logs (md5(query));

-- ============================================================
-- TABLE : contact_messages
-- ============================================================

CREATE TABLE contact_messages (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name        VARCHAR(100) NOT NULL,
    email       VARCHAR(200) NOT NULL,
    subject     VARCHAR(50)  NOT NULL,
    budget      VARCHAR(20),
    message     TEXT NOT NULL,
    read        BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_contact_read     ON contact_messages (read, created_at DESC);

-- ============================================================
-- TABLE : download_stats  (tracking CV)
-- ============================================================

CREATE TABLE download_stats (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    resource    VARCHAR(100) NOT NULL DEFAULT 'cv',
    ip_hash     VARCHAR(64),                -- hash de l'IP (RGPD)
    user_agent  VARCHAR(300),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_downloads_resource ON download_stats (resource, created_at DESC);

-- ============================================================
-- VUES UTILES
-- ============================================================

-- Vue résumé des projets (sans le contenu MDX lourd)
CREATE VIEW v_projects_list AS
SELECT
    id, slug, title, tagline, description,
    status, cover_url, github_url, demo_url,
    tags, stack, created_at, updated_at,
    (SELECT COUNT(*) FROM project_chunks pc WHERE pc.project_id = p.id)
        AS chunks_count,
    (SELECT COUNT(*) FROM project_images pi WHERE pi.project_id = p.id)
        AS images_count
FROM projects p;

-- Vue stats du dashboard admin
CREATE VIEW v_admin_stats AS
SELECT
    (SELECT COUNT(*) FROM projects)                     AS projects_total,
    (SELECT COUNT(*) FROM projects WHERE status='live') AS projects_live,
    (SELECT COUNT(*) FROM projects WHERE status='wip')  AS projects_wip,
    (SELECT COUNT(*) FROM project_chunks)               AS chunks_total,
    (SELECT COUNT(*) FROM project_chunks WHERE embedding IS NOT NULL)
                                                        AS chunks_indexed,
    (SELECT COUNT(*) FROM chat_logs)                    AS chat_total,
    (SELECT COUNT(*) FROM chat_logs
     WHERE created_at >= NOW() - INTERVAL '7 days')     AS chat_this_week,
    (SELECT AVG(response_time_ms) FROM chat_logs
     WHERE response_time_ms IS NOT NULL)                AS avg_response_ms,
    (SELECT COUNT(DISTINCT session_id) FROM chat_logs)  AS unique_sessions,
    (SELECT MAX(created_at) FROM project_chunks)        AS last_indexed_at,
    (SELECT COUNT(*) FROM download_stats WHERE resource='cv')
                                                        AS cv_downloads;

-- ============================================================
-- DONNÉES INITIALES (seed minimal)
-- ============================================================

-- Skills de base
INSERT INTO skills (name, category, level, icon, sort_order) VALUES
    ('Next.js',     'frontend',  5, 'brand-nextjs',    1),
    ('React',       'frontend',  5, 'brand-react',     2),
    ('TypeScript',  'frontend',  4, 'brand-typescript',3),
    ('Tailwind',    'frontend',  4, 'brand-tailwind',  4),
    ('FastAPI',     'backend',   5, 'brand-python',    1),
    ('Python',      'backend',   5, 'brand-python',    2),
    ('PostgreSQL',  'database',  4, 'database',        1),
    ('pgvector',    'database',  4, 'database',        2),
    ('Docker',      'devops',    4, 'brand-docker',    1),
    ('AWS S3',      'devops',    3, 'cloud',           2);

-- ============================================================
-- REQUÊTE RAG (référence)
-- Recherche par similarité cosinus — utilisée dans retriever.py
-- ============================================================

-- EXPLAIN ANALYZE
-- SELECT
--     pc.id,
--     pc.chunk_text,
--     pc.metadata_,
--     pc.project_id,
--     p.title  AS project_title,
--     p.slug   AS project_slug,
--     1 - (pc.embedding <=> $1::vector) AS score
-- FROM project_chunks pc
-- JOIN projects p ON p.id = pc.project_id
-- WHERE p.status = 'live'
--   AND 1 - (pc.embedding <=> $1::vector) >= 0.35
-- ORDER BY pc.embedding <=> $1::vector
-- LIMIT 5;

