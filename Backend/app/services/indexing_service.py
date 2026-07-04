"""
RAG indexing service — chunks project MDX content and stores embeddings.
Full implementation lives in the /rag router milestone; this stub keeps
the projects router functional in the meantime.
"""
import logging
import uuid

from sqlalchemy.ext.asyncio import AsyncSession

logger = logging.getLogger(__name__)


async def index_project(db: AsyncSession, project_id: uuid.UUID) -> None:
    """Chunk project content and upsert embeddings into project_chunks."""
    logger.info("index_project called for project_id=%s (not yet implemented)", project_id)
