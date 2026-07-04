import uuid
from typing import List

from fastapi import APIRouter, BackgroundTasks, Depends, Request, Response
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import AdminRequired, Filters, Pagination, PaginatedResponse
from app.middleware.rate_limiter import limiter
from app.schemas.project import ProjectCreate, ProjectListItem, ProjectResponse, ProjectUpdate
from app.services import indexing_service, project_service, revalidation_service
from app.utils.sanitize import sanitize_html

router = APIRouter(prefix="/projects", tags=["Projects"])

_CACHE_SHORT = "public, max-age=60"
_CACHE_LONG = "public, max-age=300"


@router.get("", response_model=PaginatedResponse[ProjectListItem])
@limiter.limit("60/minute")
async def list_projects(
    request: Request,
    filters: Filters,
    pagination: Pagination,
    db: AsyncSession = Depends(get_db),
):
    projects, total = await project_service.get_projects(
        db,
        status=filters.status.value if filters.status else None,
        tags=filters.tags,
        search=filters.search,
        limit=pagination.limit,
        offset=pagination.offset,
    )
    response = PaginatedResponse.build(
        items=[ProjectListItem.model_validate(p) for p in projects],
        total=total,
        pagination=pagination,
    )
    return JSONResponse(
        content=response.model_dump(mode="json"),
        headers={"Cache-Control": _CACHE_SHORT},
    )


# ⚠️ Must be declared before /{slug} to avoid "tags" being matched as a slug.
@router.get("/tags", response_model=List[str])
async def list_tags(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        text(
            "SELECT DISTINCT unnest(tags) AS tag"
            " FROM projects WHERE status = 'live'"
            " ORDER BY 1"
        )
    )
    return [row[0] for row in result.fetchall()]


@router.get("/{slug}", response_model=ProjectResponse)
async def get_project(slug: str, db: AsyncSession = Depends(get_db)):
    project = await project_service.get_project_by_slug(db, slug)
    return JSONResponse(
        content=ProjectResponse.model_validate(project).model_dump(mode="json"),
        headers={"Cache-Control": _CACHE_LONG},
    )


@router.get("/{slug}/related", response_model=List[ProjectListItem])
async def related_projects(slug: str, db: AsyncSession = Depends(get_db)):
    project = await project_service.get_project_by_slug(db, slug)

    if not project.tags:
        return []

    result = await db.execute(
        text(
            """
            SELECT id
            FROM projects
            WHERE status = 'live'
              AND id != :pid
              AND tags && :tags
            ORDER BY cardinality(
                ARRAY(SELECT unnest(tags) INTERSECT SELECT unnest(:tags))
            ) DESC
            LIMIT 3
            """
        ),
        {"pid": str(project.id), "tags": project.tags},
    )
    ids = [row[0] for row in result.fetchall()]

    if not ids:
        return []

    related = await project_service.get_projects_by_ids(db, ids)
    return [ProjectListItem.model_validate(p) for p in related]


# ── Write endpoints (admin only) ──────────────────────────────────────────────


@router.post("", response_model=ProjectResponse, status_code=201)
async def create_project(
    body: ProjectCreate,
    background: BackgroundTasks,
    _: AdminRequired,
    db: AsyncSession = Depends(get_db),
):
    if body.description is not None:
        body.description = sanitize_html(body.description)
    async with db.begin():
        project = await project_service.create_project(db, body)
        response = ProjectResponse.model_validate(project)

    background.add_task(indexing_service.index_project, db, response.id)
    background.add_task(revalidation_service.revalidate_nextjs, response.slug)

    return response


@router.put("/{project_id}", response_model=ProjectResponse)
async def update_project(
    project_id: uuid.UUID,
    body: ProjectUpdate,
    background: BackgroundTasks,
    _: AdminRequired,
    db: AsyncSession = Depends(get_db),
):
    if body.description is not None:
        body.description = sanitize_html(body.description)
    async with db.begin():
        project = await project_service.update_project(db, project_id, body)
        response = ProjectResponse.model_validate(project)

    if body.content is not None:
        background.add_task(indexing_service.index_project, db, response.id)

    background.add_task(revalidation_service.revalidate_nextjs, response.slug)

    return response


@router.delete("/{project_id}", status_code=204)
async def delete_project(
    project_id: uuid.UUID,
    _: AdminRequired,
    db: AsyncSession = Depends(get_db),
):
    async with db.begin():
        await project_service.delete_project(db, project_id)

    return Response(status_code=204)


@router.post("/{project_id}/revalidate")
async def revalidate_project(
    project_id: uuid.UUID,
    background: BackgroundTasks,
    _: AdminRequired,
    db: AsyncSession = Depends(get_db),
):
    project = await project_service.get_project_by_id(db, project_id)
    background.add_task(indexing_service.index_project, db, project.id)
    return {"status": "reindexing", "project_id": str(project.id)}
