import os
import sys
from logging.config import fileConfig

from sqlalchemy import engine_from_config, pool

from alembic import context

sys.path.insert(0, os.path.realpath(os.path.join(os.path.dirname(__file__), "..")))

from app.config import settings
from app.database import Base
from app.models.project import Project
from app.models.project_chunk import ProjectChunk
from app.models.project_image import ProjectImage
from app.models.skill import Skill
from app.models.chat_log import ChatLog
from app.models.contact_message import ContactMessage
from app.models.download_stat import DownloadStat

# noqa: F401 — imports register models against Base.metadata so Alembic detects all tables
__all__ = [Project, ProjectChunk, ProjectImage, Skill, ChatLog, ContactMessage, DownloadStat]

config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# Swap asyncpg driver for psycopg2 so Alembic can use a sync connection.
sync_url = settings.DATABASE_URL.replace("+asyncpg", "+psycopg2")
config.set_main_option("sqlalchemy.url", sync_url)

target_metadata = Base.metadata


def run_migrations_offline() -> None:
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True,
        compare_server_default=True,
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )
    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            include_schemas=True,
            compare_type=True,
            compare_server_default=True,
        )
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
