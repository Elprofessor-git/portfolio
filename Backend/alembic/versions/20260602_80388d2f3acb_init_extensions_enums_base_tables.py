"""init_extensions_enums_base_tables

Revision ID: 80388d2f3acb
Revises: e2a4c6f8b0d1
Create Date: 2026-06-02 00:27:20.858749

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision: str = "80388d2f3acb"
down_revision: Union[str, Sequence[str], None] = "e2a4c6f8b0d1"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Extensions PostgreSQL
    op.execute("CREATE EXTENSION IF NOT EXISTS vector")
    op.execute('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"')
    op.execute("CREATE EXTENSION IF NOT EXISTS pg_trgm")

    # 2. ENUMs — DO block pour l'idempotence (CREATE TYPE ne supporte pas IF NOT EXISTS)
    op.execute("""
        DO $$ BEGIN
            CREATE TYPE project_status AS ENUM ('live', 'wip', 'archived');
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$
    """)
    op.execute("""
        DO $$ BEGIN
            CREATE TYPE skill_category AS ENUM
            ('frontend', 'backend', 'database', 'devops', 'other');
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$
    """)

    # 3. Table projects
    op.create_table(
        "projects",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("uuid_generate_v4()"),
            primary_key=True,
        ),
        sa.Column("slug", sa.String(200), nullable=False, unique=True),
        sa.Column("title", sa.String(300), nullable=False),
        sa.Column("tagline", sa.String(500)),
        sa.Column("description", sa.Text()),
        sa.Column("content", sa.Text()),
        sa.Column(
            "status",
            postgresql.ENUM("live", "wip", "archived", name="project_status", create_type=False),
            nullable=False,
            server_default="wip",
        ),
        sa.Column("cover_url", sa.String(500)),
        sa.Column("github_url", sa.String(500)),
        sa.Column("demo_url", sa.String(500)),
        sa.Column("tags", postgresql.ARRAY(sa.Text()), server_default="{}"),
        sa.Column("stack", postgresql.JSONB(), server_default="[]"),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("NOW()"),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("NOW()"),
        ),
        if_not_exists=True,
    )

    # 4. Table skills
    op.create_table(
        "skills",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("uuid_generate_v4()"),
            primary_key=True,
        ),
        sa.Column("name", sa.String(100), nullable=False),
        sa.Column(
            "category",
            postgresql.ENUM(
                "frontend", "backend", "database", "devops", "other",
                name="skill_category",
                create_type=False,
            ),
            nullable=False,
        ),
        sa.Column("level", sa.SmallInteger(), server_default="3"),
        sa.Column("icon", sa.String(100)),
        sa.Column("years", sa.SmallInteger()),
        sa.Column("sort_order", sa.Integer(), server_default="0"),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("NOW()"),
        ),
        if_not_exists=True,
    )

    # 5. Trigger updated_at sur projects
    op.execute("""
        CREATE OR REPLACE FUNCTION set_updated_at()
        RETURNS TRIGGER AS $$
        BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
        $$ LANGUAGE plpgsql
    """)
    op.execute("""
        CREATE OR REPLACE TRIGGER trg_projects_updated_at
        BEFORE UPDATE ON projects
        FOR EACH ROW EXECUTE FUNCTION set_updated_at()
    """)


def downgrade() -> None:
    op.execute("DROP TRIGGER IF EXISTS trg_projects_updated_at ON projects")
    op.execute("DROP FUNCTION IF EXISTS set_updated_at")
    op.drop_table("skills")
    op.drop_table("projects")
    op.execute("DROP TYPE IF EXISTS skill_category")
    op.execute("DROP TYPE IF EXISTS project_status")
    op.execute("DROP EXTENSION IF EXISTS pg_trgm")
    op.execute('DROP EXTENSION IF EXISTS "uuid-ossp"')
    op.execute("DROP EXTENSION IF EXISTS vector")
