-- =============================================================================
-- pgvector_queries.sql — Référence debug & monitoring du pipeline RAG
-- =============================================================================
-- Usage : psql $DATABASE_URL -f scripts/pgvector_queries.sql
--         ou copier/coller les blocs individuels dans psql.
--
-- Index réels de ce projet :
--   idx_chunks_embedding_hnsw   HNSW  vector_cosine_ops  m=16 ef_construction=64
--   idx_chunks_metadata         GIN   metadata (JSONB)
--   idx_chunks_project_id       BTREE project_id
--   idx_projects_fts            GIN   to_tsvector('french', title||description)
-- =============================================================================


-- =============================================================================
-- 1. VÉRIFIER QUE L'INDEX HNSW EST UTILISÉ
-- =============================================================================
-- Quand l'utiliser : après un déploiement, après REINDEX, ou si les réponses
-- RAG semblent lentes (> 50 ms pour < 1000 chunks = signal d'alerte).
--
-- Résultat attendu : "Index Scan using idx_chunks_embedding_hnsw on project_chunks"
-- Si tu vois "Seq Scan" → voir les tips ci-dessous.
-- -----------------------------------------------------------------------------

EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT)
SELECT
    pc.id,
    LEFT(pc.chunk_text, 60)                                          AS preview,
    1 - (pc.embedding <=> (SELECT embedding FROM project_chunks WHERE embedding IS NOT NULL LIMIT 1)) AS score
FROM project_chunks pc
JOIN projects p ON p.id = pc.project_id
WHERE p.status = 'live'
  AND pc.embedding IS NOT NULL
ORDER BY pc.embedding <=> (SELECT embedding FROM project_chunks WHERE embedding IS NOT NULL LIMIT 1)
LIMIT 5;

-- Tips si Seq Scan :
--   • Trop peu de lignes : l'optimiseur préfère le seq scan quand la table
--     est petite (< ~100 lignes). Force l'index pour tester :
--       SET enable_seqscan = off;
--       <requête>
--       SET enable_seqscan = on;   -- remettre impérativement après
--
--   • ef_search trop bas : SET hnsw.ef_search = 40; avant la requête.
--
--   • Index absent ou corrompu → voir section 7 (santé des index).


-- =============================================================================
-- 2. STATISTIQUES DES EMBEDDINGS PAR PROJET
-- =============================================================================
-- Quand l'utiliser : après un make reindex, pour vérifier que tous les projets
-- ont bien été indexés et détecter les chunks sans embedding.
--
-- avg_norm ~ 1.0 = vecteurs normalisés (text-embedding-3-small normalise).
-- chunks ≠ indexed → des chunks n'ont pas d'embedding (erreur OpenAI lors de
-- l'indexation) : relancer make reindex.
-- -----------------------------------------------------------------------------

SELECT
    p.title,
    p.slug,
    p.status,
    COUNT(pc.id)                                        AS chunks,
    COUNT(pc.embedding)                                 AS indexed,
    COUNT(pc.id) - COUNT(pc.embedding)                  AS missing,
    ROUND(AVG(vector_norm(pc.embedding))::numeric, 4)   AS avg_norm
FROM projects p
LEFT JOIN project_chunks pc ON pc.project_id = p.id
GROUP BY p.id, p.title, p.slug, p.status
ORDER BY chunks DESC;


-- =============================================================================
-- 3. CHUNKS LES PLUS SIMILAIRES À UN EMBEDDING DE RÉFÉRENCE
-- =============================================================================
-- Quand l'utiliser : tester le pipeline RAG manuellement sans passer par
-- l'API — utile pour valider qu'une requête retourne les bons chunks.
--
-- Comment fournir ton vrai vecteur de requête :
--   1. Génère-le avec Python :
--        from app.services.embedder import embedder
--        import asyncio
--        vec = asyncio.run(embedder.embed_query("ta question ici"))
--        print("[" + ",".join(str(x) for x in vec) + "]")
--   2. Remplace le subquery LIMIT 1 par : '[0.123, -0.045, ...]'::vector(1536)
-- -----------------------------------------------------------------------------

WITH query_vec AS (
    -- Remplace par ton vrai embedding de test (voir instructions ci-dessus)
    SELECT embedding AS vec
    FROM project_chunks
    WHERE embedding IS NOT NULL
    LIMIT 1
)
SELECT
    LEFT(pc.chunk_text, 120)                            AS chunk_preview,
    p.title                                             AS projet,
    p.slug,
    ROUND((1 - (pc.embedding <=> q.vec))::numeric, 4)  AS score,
    pc.metadata->>'section'                             AS section
FROM project_chunks pc
JOIN projects p   ON p.id = pc.project_id
CROSS JOIN query_vec q
WHERE p.status = 'live'
  AND pc.embedding IS NOT NULL
ORDER BY score DESC
LIMIT 10;


-- =============================================================================
-- 4. DISTRIBUTION DES SCORES — CALIBRATION DU SCORE_THRESHOLD
-- =============================================================================
-- Quand l'utiliser : si les réponses RAG sont hors sujet (threshold trop bas)
-- ou trop souvent vides (threshold trop haut).
--
-- Lecture :
--   score_bucket 0.8–1.0 → très pertinents
--   score_bucket 0.5–0.7 → pertinents selon la question
--   score_bucket 0.3–0.4 → bruit (candidats à exclure)
--   score_bucket < 0.3   → non pertinents
--
-- Le RetrieverService utilise SCORE_THRESHOLD = 0.35.
-- Si la majorité des chunks utiles se trouvent à 0.4+, monte à 0.40.
-- Si beaucoup de requêtes retournent 0 chunks, descends à 0.30.
-- -----------------------------------------------------------------------------

WITH scores AS (
    SELECT
        ROUND((1 - (pc.embedding <=>
            (SELECT embedding FROM project_chunks WHERE embedding IS NOT NULL LIMIT 1)
        ))::numeric, 1) AS score_bucket
    FROM project_chunks pc
    WHERE pc.embedding IS NOT NULL
)
SELECT
    score_bucket,
    COUNT(*)                            AS nb_chunks,
    REPEAT('█', (COUNT(*) / 2)::int)   AS bar
FROM scores
GROUP BY score_bucket
ORDER BY score_bucket DESC;


-- =============================================================================
-- 5. ANALYSE DES CONVERSATIONS RAG RÉCENTES
-- =============================================================================
-- Quand l'utiliser : monitoring quotidien, investiguer une régression de
-- qualité, identifier les questions les plus fréquentes.
-- -----------------------------------------------------------------------------

-- 5a. Dernières conversations avec temps de réponse et chunks utilisés
SELECT
    LEFT(cl.query, 80)                      AS question,
    cl.response_time_ms                     AS ms,
    array_length(cl.chunks_used, 1)         AS nb_chunks,
    cl.created_at::timestamptz(0)           AS at
FROM chat_logs cl
ORDER BY cl.created_at DESC
LIMIT 20;

-- 5b. Conversations lentes (> 3 secondes = signal de problème LLM ou réseau)
SELECT
    LEFT(cl.query, 80)          AS question,
    cl.response_time_ms         AS ms,
    cl.created_at::timestamptz(0) AS at
FROM chat_logs cl
WHERE cl.response_time_ms > 3000
ORDER BY cl.response_time_ms DESC
LIMIT 10;

-- 5c. Percentiles de temps de réponse (vue d'ensemble santé)
SELECT
    COUNT(*)                                                    AS total,
    ROUND(AVG(response_time_ms))                                AS avg_ms,
    PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY response_time_ms) AS p50_ms,
    PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY response_time_ms) AS p95_ms,
    MAX(response_time_ms)                                       AS max_ms
FROM chat_logs
WHERE response_time_ms IS NOT NULL;

-- 5d. Questions fréquentes (détecte les thèmes non couverts par les projets)
SELECT
    LEFT(query, 60)     AS question_tronquee,
    COUNT(*)            AS occurrences
FROM chat_logs
GROUP BY LEFT(query, 60)
HAVING COUNT(*) > 1
ORDER BY occurrences DESC
LIMIT 15;


-- =============================================================================
-- 6. TAILLE ET OCCUPATION MÉMOIRE DES INDEX
-- =============================================================================
-- Quand l'utiliser : avant un déploiement en prod pour estimer la RAM requise
-- (l'index HNSW est chargé en mémoire lors de la première requête).
-- Règle pratique : prévoir 2× la taille de l'index en RAM disponible.
-- -----------------------------------------------------------------------------

SELECT
    indexname,
    pg_size_pretty(pg_relation_size(indexname::regclass))   AS taille_index,
    pg_size_pretty(pg_total_relation_size(tablename::regclass)) AS taille_table
FROM pg_indexes
WHERE tablename IN ('project_chunks', 'projects', 'chat_logs')
ORDER BY pg_relation_size(indexname::regclass) DESC;

-- Taille de l'index HNSW seul (raccourci)
SELECT pg_size_pretty(pg_relation_size('idx_chunks_embedding_hnsw')) AS hnsw_index_size;


-- =============================================================================
-- 7. SANTÉ DES INDEX ET STATISTIQUES D'UTILISATION
-- =============================================================================
-- Quand l'utiliser : après un REINDEX ou si tu suspectes que l'index n'est
-- pas utilisé (idx_scan = 0 après plusieurs jours de trafic = problème).
-- -----------------------------------------------------------------------------

-- 7a. Utilisation réelle des index (nombre de scans depuis le dernier ANALYZE)
SELECT
    schemaname,
    tablename,
    indexname,
    idx_scan        AS nb_utilisations,
    idx_tup_read    AS lignes_lues_via_index,
    idx_tup_fetch   AS lignes_fetchees
FROM pg_stat_user_indexes
WHERE tablename IN ('project_chunks', 'projects', 'chat_logs')
ORDER BY idx_scan DESC;

-- 7b. Index présents (vérifie que idx_chunks_embedding_hnsw existe bien)
SELECT
    indexname,
    indexdef
FROM pg_indexes
WHERE tablename = 'project_chunks'
ORDER BY indexname;

-- 7c. Chunks orphelins (project_id sans projet correspondant — ne devrait jamais arriver)
SELECT COUNT(*) AS orphans
FROM project_chunks pc
LEFT JOIN projects p ON p.id = pc.project_id
WHERE p.id IS NULL;

-- 7d. Bloat : chunks sans embedding après indexation (erreurs OpenAI silencieuses)
SELECT
    COUNT(*)                            AS total_chunks,
    COUNT(embedding)                    AS avec_embedding,
    COUNT(*) - COUNT(embedding)         AS sans_embedding,
    ROUND(100.0 * COUNT(embedding) / NULLIF(COUNT(*), 0), 1) AS pct_indexe
FROM project_chunks;


-- =============================================================================
-- 8. RECHERCHE FULL-TEXT (pg_trgm) — COMPLÉMENT AU PIPELINE VECTORIEL
-- =============================================================================
-- Quand l'utiliser : débugger retrieve_hybrid(), ou trouver manuellement
-- un chunk contenant un terme exact que le vecteur ne capte pas.
-- Nécessite l'extension pg_trgm (déjà installée par la migration init).
-- -----------------------------------------------------------------------------

-- 8a. Similarité trigramme sur chunk_text (bonne pour les fautes d'orthographe)
SELECT
    LEFT(pc.chunk_text, 100)                        AS chunk_preview,
    p.title,
    ROUND(similarity(pc.chunk_text, 'FastAPI')::numeric, 3) AS trgm_score
FROM project_chunks pc
JOIN projects p ON p.id = pc.project_id
WHERE similarity(pc.chunk_text, 'FastAPI') > 0.1
ORDER BY trgm_score DESC
LIMIT 10;

-- 8b. ts_rank FTS (utilisé dans retrieve_hybrid)
SELECT
    LEFT(pc.chunk_text, 100)    AS chunk_preview,
    p.title,
    ts_rank(
        to_tsvector('french', pc.chunk_text),
        plainto_tsquery('french', 'authentification JWT')
    )                           AS fts_score
FROM project_chunks pc
JOIN projects p ON p.id = pc.project_id
WHERE to_tsvector('french', pc.chunk_text)
      @@ plainto_tsquery('french', 'authentification JWT')
ORDER BY fts_score DESC
LIMIT 10;
