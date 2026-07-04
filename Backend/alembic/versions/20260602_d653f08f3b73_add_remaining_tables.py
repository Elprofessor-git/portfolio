"""add_remaining_tables

Revision ID: d653f08f3b73
Revises: 86704309a6b0
Create Date: 2026-06-02 00:30:18.997910

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "d653f08f3b73"
down_revision: Union[str, Sequence[str], None] = "86704309a6b0"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # project_images
    op.create_table(
        "project_images",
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
        sa.Column("url", sa.String(500), nullable=False),
        sa.Column("s3_key", sa.String(500)),
        sa.Column("alt", sa.String(300)),
        sa.Column("caption", sa.String(500)),
        sa.Column("sort_order", sa.Integer(), server_default="0"),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("NOW()"),
        ),
        if_not_exists=True,
    )
    op.create_index(
        "idx_images_project_sort",
        "project_images",
        ["project_id", "sort_order"],
        if_not_exists=True,
    )
    # Colonnes absentes de la migration initiale — ajoutées idempotentement
    op.add_column("project_images", sa.Column("s3_key", sa.String(500)), if_not_exists=True)
    op.add_column(
        "project_images",
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("NOW()")),
        if_not_exists=True,
    )

    # chat_logs
    op.create_table(
        "chat_logs",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("uuid_generate_v4()"),
            primary_key=True,
        ),
        sa.Column("session_id", sa.String(100), nullable=False),
        sa.Column("query", sa.Text(), nullable=False),
        sa.Column("response", sa.Text()),
        sa.Column(
            "chunks_used",
            postgresql.ARRAY(sa.Text()),
            server_default="{}",
        ),
        sa.Column("response_time_ms", sa.Integer()),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("NOW()"),
        ),
        if_not_exists=True,
    )
    op.create_index(
        "idx_chat_session",
        "chat_logs",
        ["session_id", "created_at"],
        if_not_exists=True,
    )
    op.create_index(
        "idx_chat_chunks",
        "chat_logs",
        ["chunks_used"],
        postgresql_using="gin",
        if_not_exists=True,
    )

    # contact_messages
    op.create_table(
        "contact_messages",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("uuid_generate_v4()"),
            primary_key=True,
        ),
        sa.Column("name", sa.String(100), nullable=False),
        sa.Column("email", sa.String(200), nullable=False),
        sa.Column("subject", sa.String(50), nullable=False),
        sa.Column("budget", sa.String(20)),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("read", sa.Boolean(), server_default="false"),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("NOW()"),
        ),
        if_not_exists=True,
    )

    # download_stats
    op.create_table(
        "download_stats",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("uuid_generate_v4()"),
            primary_key=True,
        ),
        sa.Column("resource", sa.String(100), server_default="cv"),
        sa.Column("ip_hash", sa.String(64)),
        sa.Column("user_agent", sa.String(300)),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("NOW()"),
        ),
        if_not_exists=True,
    )


def downgrade() -> None:
    op.drop_table("download_stats")
    op.drop_table("contact_messages")
    op.drop_index("idx_chat_chunks", table_name="chat_logs")
    op.drop_index("idx_chat_session", table_name="chat_logs")
    op.drop_table("chat_logs")
    op.drop_index("idx_images_project_sort", table_name="project_images")
    op.drop_table("project_images")
