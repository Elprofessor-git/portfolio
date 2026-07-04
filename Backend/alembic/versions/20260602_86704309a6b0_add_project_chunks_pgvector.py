"""add_project_chunks_pgvector

Revision ID: 86704309a6b0
Revises: 80388d2f3acb
Create Date: 2026-06-02 00:28:32.273201

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from pgvector.sqlalchemy import Vector
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "86704309a6b0"
down_revision: Union[str, Sequence[str], None] = "80388d2f3acb"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Table project_chunks avec le type Vector de pgvector
    op.create_table(
        "project_chunks",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("uuid_generate_v4()"),
            primary_key=True,
        ),
        sa.Column(
            "project_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("projects.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("chunk_index", sa.Integer(), nullable=False),
        sa.Column("chunk_text", sa.Text(), nullable=False),
        sa.Column("embedding", Vector(1536)),
        # Colonne nommée 'metadata' en DB — le modèle l'expose sous metadata_
        # car 'metadata' est un attribut réservé de SQLAlchemy DeclarativeBase.
        sa.Column("metadata", postgresql.JSONB(), server_default="{}", nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("NOW()"),
        ),
        sa.UniqueConstraint("project_id", "chunk_index", name="uq_chunk_project_index"),
        if_not_exists=True,
    )

    # 2. Index B-tree standard
    op.create_index(
        "idx_chunks_project_id", "project_chunks", ["project_id"],
        if_not_exists=True,
    )
    # GIN sur le champ 'metadata' (nom DB, pas l'attribut Python metadata_)
    op.create_index(
        "idx_chunks_metadata",
        "project_chunks",
        ["metadata"],
        postgresql_using="gin",
        if_not_exists=True,
    )

    # 3. Index HNSW pgvector (raw SQL — Alembic ne supporte pas nativement)
    # ⚠️ Peut prendre quelques secondes sur un grand dataset.
    # En production avec > 100k vecteurs, augmenter ef_construction à 128.
    op.execute("""
        CREATE INDEX IF NOT EXISTS idx_chunks_embedding_hnsw
        ON project_chunks
        USING hnsw (embedding vector_cosine_ops)
        WITH (m = 16, ef_construction = 64)
    """)


def downgrade() -> None:
    op.execute("DROP INDEX IF EXISTS idx_chunks_embedding_hnsw")
    op.drop_index("idx_chunks_metadata", table_name="project_chunks")
    op.drop_index("idx_chunks_project_id", table_name="project_chunks")
    op.drop_table("project_chunks")
