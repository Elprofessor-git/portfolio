"""add_views_and_search_indexes

Revision ID: 12a7abc9bbae
Revises: d653f08f3b73
Create Date: 2026-06-02 00:31:37.760312

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "12a7abc9bbae"
down_revision: Union[str, Sequence[str], None] = "d653f08f3b73"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Index full-text sur projects pour la recherche
    op.execute("""
        CREATE INDEX IF NOT EXISTS idx_projects_fts
        ON projects
        USING gin(to_tsvector('french',
            coalesce(title,'') || ' ' ||
            coalesce(description,'') || ' ' ||
            coalesce(tagline,'')))
    """)
    op.create_index(
        "idx_projects_tags", "projects", ["tags"],
        postgresql_using="gin",
        if_not_exists=True,
    )
    op.create_index(
        "idx_projects_updated",
        "projects",
        [sa.text("updated_at DESC")],
        if_not_exists=True,
    )

    # Vue v_projects_list (sans le contenu MDX lourd)
    op.execute("""
        CREATE OR REPLACE VIEW v_projects_list AS
        SELECT
            p.id, p.slug, p.title, p.tagline, p.description,
            p.status, p.cover_url, p.github_url, p.demo_url,
            p.tags, p.stack, p.created_at, p.updated_at,
            COUNT(DISTINCT pc.id) AS chunks_count,
            COUNT(DISTINCT pi.id) AS images_count
        FROM projects p
        LEFT JOIN project_chunks pc ON pc.project_id = p.id
        LEFT JOIN project_images pi ON pi.project_id = p.id
        GROUP BY p.id
    """)

    # Vue v_admin_stats (dashboard)
    op.execute("""
        CREATE OR REPLACE VIEW v_admin_stats AS
        SELECT
            (SELECT COUNT(*) FROM projects)                      AS projects_total,
            (SELECT COUNT(*) FROM projects WHERE status='live')  AS projects_live,
            (SELECT COUNT(*) FROM projects WHERE status='wip')   AS projects_wip,
            (SELECT COUNT(*) FROM project_chunks)                AS chunks_total,
            (SELECT COUNT(*) FROM project_chunks
             WHERE embedding IS NOT NULL)                        AS chunks_indexed,
            (SELECT COUNT(*) FROM chat_logs)                     AS chat_total,
            (SELECT COUNT(*) FROM chat_logs
             WHERE created_at >= NOW() - INTERVAL '7 days')      AS chat_this_week,
            (SELECT AVG(response_time_ms)::int FROM chat_logs
             WHERE response_time_ms IS NOT NULL)                 AS avg_response_ms,
            (SELECT COUNT(DISTINCT session_id) FROM chat_logs)   AS unique_sessions,
            (SELECT MAX(created_at) FROM project_chunks)         AS last_indexed_at,
            (SELECT COUNT(*) FROM download_stats
             WHERE resource='cv')                                AS cv_downloads
    """)


def downgrade() -> None:
    op.execute("DROP VIEW IF EXISTS v_admin_stats")
    op.execute("DROP VIEW IF EXISTS v_projects_list")
    op.drop_index("idx_projects_updated", table_name="projects")
    op.drop_index("idx_projects_tags", table_name="projects")
    op.execute("DROP INDEX IF EXISTS idx_projects_fts")
