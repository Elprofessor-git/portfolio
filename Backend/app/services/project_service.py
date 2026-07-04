import re
import unicodedata
import uuid
from typing import List, Tuple

from sqlalchemy import delete, func, or_, select
from sqlalchemy.dialects.postgresql import array
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.exceptions import ProjectNotFound, SlugAlreadyExists
from app.models.project import Project
from app.models.project_chunk import ProjectChunk
from app.models.project_image import ProjectImage
from app.schemas.project import ProjectCreate, ProjectUpdate


def slugify(title: str) -> str:
    """Lowercase, strip accents, replace spaces/special chars with hyphens."""
    normalized = unicodedata.normalize("NFD", title)
    ascii_only = normalized.encode("ascii", "ignore").decode("ascii")
    lower = ascii_only.lower()
    slug = re.sub(r"[^a-z0-9]+", "-", lower)
    return slug.strip("-")


async def _unique_slug(db: AsyncSession, base: str) -> str:
    """Return base slug, appending -2, -3, … until it is unique."""
    candidate = base
    suffix = 2
    while True:
        exists = await db.scalar(
            select(Project.id).where(Project.slug == candidate)
        )
        if exists is None:
            return candidate
        candidate = f"{base}-{suffix}"
        suffix += 1


async def get_projects(
    db: AsyncSession,
    *,
    status: str | None = None,
    tags: list[str] | None = None,
    search: str | None = None,
    limit: int = 20,
    offset: int = 0,
) -> Tuple[List[Project], int]:
    query = (
        select(Project)
        .options(selectinload(Project.images))
        .order_by(Project.created_at.desc())
    )

    if status:
        query = query.where(Project.status == status)

    if tags:
        query = query.where(Project.tags.overlap(array(tags)))

    if search:
        pattern = f"%{search}%"
        query = query.where(
            or_(
                Project.title.ilike(pattern),
                Project.description.ilike(pattern),
            )
        )

    count_query = select(func.count()).select_from(query.subquery())
    total: int = await db.scalar(count_query) or 0

    result = await db.execute(query.limit(limit).offset(offset))
    projects = list(result.scalars().all())

    return projects, total


async def get_project_by_slug(db: AsyncSession, slug: str) -> Project:
    result = await db.execute(
        select(Project)
        .options(
            selectinload(Project.images),
            selectinload(Project.chunks),
        )
        .where(Project.slug == slug)
    )
    project = result.scalar_one_or_none()
    if project is None:
        raise ProjectNotFound(slug)
    return project


async def get_project_by_id(db: AsyncSession, project_id: uuid.UUID) -> Project:
    result = await db.execute(
        select(Project)
        .options(selectinload(Project.images))
        .where(Project.id == project_id)
    )
    project = result.scalar_one_or_none()
    if project is None:
        raise ProjectNotFound(str(project_id))
    return project


async def create_project(db: AsyncSession, data: ProjectCreate) -> Project:
    if data.slug:
        # Caller provided an explicit slug — enforce uniqueness strictly.
        exists = await db.scalar(select(Project.id).where(Project.slug == data.slug))
        if exists is not None:
            raise SlugAlreadyExists(data.slug)
        slug = data.slug
    else:
        slug = await _unique_slug(db, slugify(data.title))

    stack_dicts = [s.model_dump() for s in data.stack]

    project = Project(
        slug=slug,
        title=data.title,
        tagline=data.tagline,
        description=data.description,
        content=data.content,
        status=data.status.value,
        cover_url=data.cover_url,
        github_url=data.github_url,
        demo_url=data.demo_url,
        tags=data.tags,
        stack=stack_dicts,
    )
    db.add(project)
    await db.flush()

    if hasattr(data, "images") and data.images:
        for img in data.images:
            db.add(ProjectImage(project_id=project.id, **img.model_dump()))
        await db.flush()

    # Re-query with selectinload to eagerly populate all attributes + relationships.
    result = await db.execute(
        select(Project).options(selectinload(Project.images)).where(Project.id == project.id)
    )
    return result.scalar_one()


async def update_project(
    db: AsyncSession,
    project_id: uuid.UUID,
    data: ProjectUpdate,
) -> Project:
    project = await get_project_by_id(db, project_id)  # raises ProjectNotFound if absent

    patch = data.model_dump(exclude_none=True)

    if "stack" in patch:
        patch["stack"] = [
            s.model_dump() if hasattr(s, "model_dump") else s
            for s in data.stack  # type: ignore[union-attr]
        ]

    if "status" in patch and hasattr(patch["status"], "value"):
        patch["status"] = patch["status"].value

    for field, value in patch.items():
        if field == "images":
            continue
        setattr(project, field, value)

    if "images" in patch:
        await db.execute(
            delete(ProjectImage).where(ProjectImage.project_id == project.id)
        )
        for img in data.images:  # type: ignore[union-attr]
            db.add(
                ProjectImage(
                    project_id=project.id,
                    **img.model_dump() if hasattr(img, "model_dump") else img,
                )
            )

    await db.flush()

    # Re-query to get fresh server-computed values (updated_at) + relationships.
    result = await db.execute(
        select(Project).options(selectinload(Project.images)).where(Project.id == project.id)
    )
    return result.scalar_one()


async def get_projects_by_ids(
    db: AsyncSession, ids: list[uuid.UUID | str]
) -> List[Project]:
    """Return projects in the order given by ids."""
    uuid_ids = [uuid.UUID(str(i)) for i in ids]
    result = await db.execute(
        select(Project)
        .options(selectinload(Project.images))
        .where(Project.id.in_(uuid_ids))
    )
    projects = {p.id: p for p in result.scalars().all()}
    return [projects[i] for i in uuid_ids if i in projects]


async def delete_project(db: AsyncSession, project_id: uuid.UUID) -> None:
    await get_project_by_id(db, project_id)  # raises ProjectNotFound if absent
    await db.execute(delete(Project).where(Project.id == project_id))
