import logging
import uuid

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.project import Project
from app.models.project_chunk import ProjectChunk
from app.services.chunker import chunker
from app.services.embedder import embedder

logger = logging.getLogger(__name__)


class IndexerService:
    async def index_project(
        self, project_id: uuid.UUID, db: AsyncSession
    ) -> dict:
        # 1. Load full project with relationships
        result = await db.execute(
            select(Project)
            .options(selectinload(Project.images))
            .where(Project.id == project_id)
        )
        project = result.scalar_one_or_none()
        if project is None:
            raise ValueError(f"Project {project_id} not found")

        # 2. Delete existing chunks (full re-index)
        await db.execute(
            delete(ProjectChunk).where(ProjectChunk.project_id == project_id)
        )

        # 3. Generate chunks
        chunks = chunker.chunk_project(project)

        # 4. Generate embeddings in batch
        texts = [c.chunk_text for c in chunks]
        embeddings = await embedder.embed_batch(texts)

        # 5. Persist chunks
        for chunk, embedding in zip(chunks, embeddings):
            db.add(
                ProjectChunk(
                    project_id=project_id,
                    chunk_index=chunk.chunk_index,
                    chunk_text=chunk.chunk_text,
                    embedding=embedding,
                    metadata_=chunk.metadata,
                )
            )
        await db.commit()

        logger.info("Indexed %d chunks for project %s", len(chunks), project.slug)
        return {"chunks_created": len(chunks), "project_id": str(project_id)}

    async def index_all_projects(self, db: AsyncSession) -> dict:
        result = await db.execute(select(Project.id))
        project_ids: list[uuid.UUID] = list(result.scalars().all())

        total = len(project_ids)
        success = 0
        errors: list[str] = []

        for project_id in project_ids:
            try:
                await self.index_project(project_id, db)
                success += 1
            except Exception as exc:
                await db.rollback()
                logger.error("Failed to index project %s: %s", project_id, exc)
                errors.append(f"{project_id}: {exc}")

        return {"total": total, "success": success, "errors": errors}


indexer = IndexerService()
