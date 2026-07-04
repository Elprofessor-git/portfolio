import asyncio
import csv
import io
import logging
import uuid
from collections.abc import Iterator
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta, timezone
from typing import Literal
from urllib.parse import urlparse
from uuid import uuid4

import httpx
from fastapi import APIRouter, BackgroundTasks, Depends, Query, Request, status
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, EmailStr
from sqlalchemy import delete, desc, distinct, func, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.database import AsyncSessionLocal, get_db
from app.dependencies import AdminRequired
from app.middleware.rate_limiter import limiter
from app.models.chat_log import ChatLog
from app.models.contact_message import ContactMessage
from app.models.project import Project
from app.models.project_chunk import ProjectChunk
from app.models.project_image import ProjectImage
from app.services.embedder import embedder
from app.services.indexer import indexer
from app.services.project_service import _unique_slug, get_project_by_id
from app.services.revalidation_service import revalidate_nextjs
from app.services.s3_service import s3

logger = logging.getLogger(__name__)

router = APIRouter(tags=["Admin"])


# ─── Reindex state (single-worker — module-level is safe) ────────────────────

@dataclass
class _ReindexState:
    running:    bool            = False
    progress:   int             = 0
    total:      int             = 0
    last_run:   datetime | None = None
    last_error: str | None      = None

_state = _ReindexState()


async def _run_reindex() -> None:
    global _state
    async with AsyncSessionLocal() as db:
        try:
            project_ids = list(
                (await db.execute(select(Project.id))).scalars().all()
            )
            _state.running  = True
            _state.total    = len(project_ids)
            _state.progress = 0
            _state.last_error = None

            for pid in project_ids:
                try:
                    await indexer.index_project(pid, db)
                except Exception as exc:
                    logger.error("Re-index error for %s: %s", pid, exc)
                    await db.rollback()
                _state.progress += 1

            _state.last_run = datetime.utcnow()
        except Exception as exc:
            logger.error("Re-index failed: %s", exc)
            _state.last_error = str(exc)
        finally:
            _state.running = False


# ─── GET /admin/stats ─────────────────────────────────────────────────────────

@router.get("/stats")
@limiter.limit("300/minute")
async def get_stats(
    request: Request,
    _auth: AdminRequired,
    db: AsyncSession = Depends(get_db),
) -> dict:
    projects_count  = await db.scalar(select(func.count(Project.id))) or 0
    live_count      = await db.scalar(
        select(func.count(Project.id)).where(Project.status == "live")
    ) or 0
    wip_count       = await db.scalar(
        select(func.count(Project.id)).where(Project.status == "wip")
    ) or 0
    chunks_count    = await db.scalar(select(func.count(ProjectChunk.id))) or 0
    chat_logs_count = await db.scalar(select(func.count(ChatLog.id))) or 0
    last_indexed_at = await db.scalar(select(func.max(ProjectChunk.created_at)))

    top_queries_rows = (
        await db.execute(
            select(ChatLog.query, func.count(ChatLog.id).label("cnt"))
            .group_by(ChatLog.query)
            .order_by(desc("cnt"))
            .limit(5)
        )
    ).all()

    recent_rows = (
        await db.execute(
            select(
                Project.id, Project.slug, Project.title,
                Project.status, Project.updated_at, Project.created_at,
            )
            .order_by(desc(func.coalesce(Project.updated_at, Project.created_at)))
            .limit(3)
        )
    ).all()

    return {
        "projects_count":  projects_count,
        "live_count":      live_count,
        "wip_count":       wip_count,
        "chunks_count":    chunks_count,
        "chat_logs_count": chat_logs_count,
        "last_indexed_at": last_indexed_at.isoformat() if last_indexed_at else None,
        "top_queries": [{"query": q, "count": c} for q, c in top_queries_rows],
        "recent_projects": [
            {
                "id":         str(r.id),
                "slug":       r.slug,
                "title":      r.title,
                "status":     r.status,
                "updated_at": (
                    (r.updated_at or r.created_at).isoformat()
                    if (r.updated_at or r.created_at) else None
                ),
            }
            for r in recent_rows
        ],
    }


# ─── POST /admin/reindex ──────────────────────────────────────────────────────

@router.post("/reindex")
async def reindex_all(
    background_tasks: BackgroundTasks,
    _auth: AdminRequired,
) -> dict:
    if _state.running:
        return {
            "status":  "already_running",
            "message": "Réindexation déjà en cours",
            "progress": _state.progress,
            "total":    _state.total,
        }
    background_tasks.add_task(_run_reindex)
    logger.info("Admin triggered full re-index")
    return {"status": "started", "message": "Réindexation en cours..."}


# ─── GET /admin/reindex/status ────────────────────────────────────────────────

@router.get("/reindex/status")
async def reindex_status(_auth: AdminRequired) -> dict:
    return {
        "running":    _state.running,
        "progress":   _state.progress,
        "total":      _state.total,
        "last_run":   _state.last_run.isoformat() if _state.last_run else None,
        "last_error": _state.last_error,
    }


# ─── POST /admin/contact-log ──────────────────────────────────────────────────

class ContactLogPayload(BaseModel):
    name:    str
    email:   EmailStr
    subject: str | None = None
    message: str


@router.post("/contact-log", status_code=status.HTTP_201_CREATED)
async def save_contact_log(
    payload: ContactLogPayload,
    _auth: AdminRequired,
    db: AsyncSession = Depends(get_db),
) -> dict:
    msg = ContactMessage(
        name=payload.name,
        email=str(payload.email),
        subject=payload.subject,
        message=payload.message,
    )
    db.add(msg)
    await db.commit()
    await db.refresh(msg)
    return {"id": str(msg.id), "created_at": msg.created_at.isoformat()}


# ─── Private helpers for /stats/overview (asyncio.gather) ────────────────────

async def _stat_projects() -> dict:
    async with AsyncSessionLocal() as db:
        row = (
            await db.execute(
                select(
                    func.count(Project.id).label("total"),
                    func.count(Project.id).filter(Project.status == "live").label("live"),
                    func.count(Project.id).filter(Project.status == "wip").label("wip"),
                    func.count(Project.id).filter(Project.status == "archived").label("archived"),
                    func.max(Project.created_at).label("last_created_at"),
                )
            )
        ).one()
        return {
            "total":           row.total or 0,
            "live":            row.live or 0,
            "wip":             row.wip or 0,
            "archived":        row.archived or 0,
            "last_created_at": row.last_created_at,
        }


async def _stat_rag() -> dict:
    async with AsyncSessionLocal() as db:
        chunks_total    = await db.scalar(select(func.count(ProjectChunk.id))) or 0
        last_indexed_at = await db.scalar(select(func.max(ProjectChunk.created_at)))
        subq = (
            select(func.count(ProjectChunk.id).label("cnt"))
            .group_by(ProjectChunk.project_id)
            .subquery()
        )
        avg_per_project = await db.scalar(select(func.avg(subq.c.cnt)))
        return {
            "chunks_total":           chunks_total,
            "chunks_per_project_avg": round(float(avg_per_project or 0), 2),
            "last_indexed_at":        last_indexed_at,
        }


async def _stat_chat() -> dict:
    async with AsyncSessionLocal() as db:
        week_ago = datetime.now(timezone.utc) - timedelta(days=7)
        row = (
            await db.execute(
                select(
                    func.count(ChatLog.id).label("total_conversations"),
                    func.count(ChatLog.id).filter(ChatLog.created_at >= week_ago).label("total_this_week"),
                    func.avg(ChatLog.response_time_ms).label("avg_response_time_ms"),
                    func.count(distinct(ChatLog.session_id)).label("unique_sessions"),
                )
            )
        ).one()
        return {
            "total_conversations":  row.total_conversations or 0,
            "total_this_week":      row.total_this_week or 0,
            "avg_response_time_ms": round(float(row.avg_response_time_ms or 0), 2),
            "unique_sessions":      row.unique_sessions or 0,
        }


async def _stat_cv_downloads() -> int:
    return 0  # download_stats table not yet implemented


# ─── GET /admin/stats/overview ────────────────────────────────────────────────

@router.get("/stats/overview")
@limiter.limit("300/minute")
async def get_stats_overview(request: Request, _auth: AdminRequired) -> dict:
    projects, rag, chat, cv_downloads = await asyncio.gather(
        _stat_projects(),
        _stat_rag(),
        _stat_chat(),
        _stat_cv_downloads(),
    )
    return {"projects": projects, "rag": rag, "chat": chat, "cv_downloads": cv_downloads}


# ─── GET /admin/stats/chat-activity ──────────────────────────────────────────

@router.get("/stats/chat-activity")
async def get_chat_activity(
    _auth: AdminRequired,
    db: AsyncSession = Depends(get_db),
    days: int = Query(default=30, ge=1, le=365),
) -> list[dict]:
    start_dt = datetime.now(timezone.utc) - timedelta(days=days)
    rows = (
        await db.execute(
            select(
                func.date(ChatLog.created_at).label("date"),
                func.count(ChatLog.id).label("count"),
            )
            .where(ChatLog.created_at >= start_dt)
            .group_by(func.date(ChatLog.created_at))
            .order_by(func.date(ChatLog.created_at))
        )
    ).all()

    counts: dict[str, int] = {str(r.date): r.count for r in rows}

    today   = date.today()
    start   = today - timedelta(days=days - 1)
    current = start
    result  = []
    while current <= today:
        day_str = current.isoformat()
        result.append({"date": day_str, "count": counts.get(day_str, 0)})
        current += timedelta(days=1)
    return result


# ─── GET /admin/stats/top-queries ────────────────────────────────────────────

@router.get("/stats/top-queries")
async def get_top_queries(
    _auth: AdminRequired,
    db: AsyncSession = Depends(get_db),
    limit: int = Query(default=10, ge=1, le=100),
) -> list[dict]:
    rows = (
        await db.execute(
            select(
                ChatLog.query,
                func.count(ChatLog.id).label("count"),
                func.avg(ChatLog.response_time_ms).label("avg_ms"),
                func.max(ChatLog.response).label("last_response"),
            )
            .group_by(ChatLog.query)
            .order_by(desc("count"))
            .limit(limit)
        )
    ).all()
    return [
        {
            "query":         r.query,
            "count":         r.count,
            "avg_ms":        round(float(r.avg_ms or 0), 2),
            "last_response": r.last_response,
        }
        for r in rows
    ]


# ─── GET /admin/stats/projects-engagement ────────────────────────────────────

@router.get("/stats/projects-engagement")
async def get_projects_engagement(
    _auth: AdminRequired,
    db: AsyncSession = Depends(get_db),
) -> list[dict]:
    rows = (
        await db.execute(
            text("""
                SELECT p.title, p.slug, COUNT(DISTINCT cl.session_id) AS mention_count
                FROM chat_logs cl
                CROSS JOIN LATERAL jsonb_array_elements_text(cl.chunks_used) AS chunk_id_text
                JOIN project_chunks pc ON pc.id::text = chunk_id_text
                JOIN projects p ON p.id = pc.project_id
                WHERE cl.chunks_used IS NOT NULL
                  AND jsonb_typeof(cl.chunks_used) = 'array'
                GROUP BY p.title, p.slug
                ORDER BY mention_count DESC
            """)
        )
    ).all()
    return [
        {"title": r.title, "slug": r.slug, "mention_count": r.mention_count}
        for r in rows
    ]


# ─── Chat-logs schemas ────────────────────────────────────────────────────────

class ChunkProject(BaseModel):
    slug:  str
    title: str


class ChatLogDetail(BaseModel):
    id:               str
    session_id_short: str
    query:            str
    response_preview: str
    response_full:    str | None
    chunks_projects:  list[ChunkProject]
    response_time_ms: int | None
    created_at:       str


# ─── Private helpers ──────────────────────────────────────────────────────────

def _short_sid(sid: str | None) -> str:
    if not sid:
        return "—"
    return sid if len(sid) <= 13 else f"{sid[:6]}…{sid[-6:]}"


def _apply_chat_filters(stmt, *, session_id, date_from, date_to, search):
    if session_id:
        stmt = stmt.where(ChatLog.session_id == session_id)
    if date_from:
        stmt = stmt.where(
            ChatLog.created_at >= datetime(date_from.year, date_from.month, date_from.day, tzinfo=timezone.utc)
        )
    if date_to:
        dt_to = datetime(date_to.year, date_to.month, date_to.day, tzinfo=timezone.utc) + timedelta(days=1)
        stmt = stmt.where(ChatLog.created_at < dt_to)
    if search:
        stmt = stmt.where(ChatLog.query.ilike(f"%{search}%"))
    return stmt


async def _resolve_chunk_projects(
    logs: list, db: AsyncSession
) -> dict[str, dict[str, str]]:
    """Return {chunk_id_str: {"slug": ..., "title": ...}} for all logs."""
    all_ids: list[str] = []
    for log in logs:
        if isinstance(log.chunks_used, list):
            for item in log.chunks_used:
                cid = item if isinstance(item, str) else (item or {}).get("id", "")
                if cid:
                    all_ids.append(str(cid))

    if not all_ids:
        return {}

    unique_ids: list
    try:
        import uuid as _uuid
        unique_ids = list({_uuid.UUID(cid) for cid in all_ids})
    except (ValueError, AttributeError):
        return {}

    rows = (
        await db.execute(
            select(ProjectChunk.id, Project.slug, Project.title)
            .join(Project, ProjectChunk.project_id == Project.id)
            .where(ProjectChunk.id.in_(unique_ids))
        )
    ).all()

    return {str(r.id): {"slug": r.slug, "title": r.title} for r in rows}


# ─── GET /admin/chat-logs/export ─────────────────────────────────────────────
# Declared before /chat-logs to avoid shadowing (defensive ordering)

@router.get("/chat-logs/export")
async def export_chat_logs(
    _auth: AdminRequired,
    db: AsyncSession = Depends(get_db),
    session_id: str | None = Query(default=None),
    date_from:  date | None = Query(default=None),
    date_to:    date | None = Query(default=None),
    search:     str | None = Query(default=None, max_length=200),
) -> StreamingResponse:
    stmt = _apply_chat_filters(
        select(ChatLog).order_by(desc(ChatLog.created_at)),
        session_id=session_id, date_from=date_from, date_to=date_to, search=search,
    )
    logs = (await db.execute(stmt)).scalars().all()

    def _generate() -> Iterator[bytes]:
        buf = io.StringIO()
        writer = csv.writer(buf, quoting=csv.QUOTE_ALL)
        writer.writerow([
            "id", "session_id", "query", "response",
            "chunks_used", "response_time_ms", "created_at",
        ])
        yield buf.getvalue().encode("utf-8-sig")  # BOM only on first chunk

        for log in logs:
            buf.truncate(0); buf.seek(0)
            writer.writerow([
                str(log.id),
                log.session_id or "",
                log.query,
                log.response or "",
                ",".join(str(c) for c in (log.chunks_used or [])),
                log.response_time_ms or "",
                log.created_at.isoformat(),
            ])
            yield buf.getvalue().encode("utf-8")

    filename = f"chat-logs-{datetime.now(timezone.utc).strftime('%Y%m%d')}.csv"
    return StreamingResponse(
        _generate(),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


# ─── GET /admin/chat-logs ─────────────────────────────────────────────────────

@router.get("/chat-logs")
async def list_chat_logs(
    _auth: AdminRequired,
    db:   AsyncSession = Depends(get_db),
    limit:      int           = Query(default=20, ge=1, le=100),
    offset:     int           = Query(default=0,  ge=0),
    session_id: str | None    = Query(default=None),
    date_from:  date | None   = Query(default=None),
    date_to:    date | None   = Query(default=None),
    search:     str | None    = Query(default=None, max_length=200),
) -> dict:
    base_stmt = _apply_chat_filters(
        select(ChatLog),
        session_id=session_id, date_from=date_from, date_to=date_to, search=search,
    )

    sq    = base_stmt.subquery()
    total = await db.scalar(
        select(func.count()).select_from(sq)
    ) or 0

    logs = (
        await db.execute(
            base_stmt.order_by(desc(ChatLog.created_at)).limit(limit).offset(offset)
        )
    ).scalars().all()

    chunk_map = await _resolve_chunk_projects(logs, db)

    items: list[ChatLogDetail] = []
    for log in logs:
        seen: set[str] = set()
        chunks_projects: list[ChunkProject] = []
        for item in (log.chunks_used or []):
            cid = item if isinstance(item, str) else (item or {}).get("id", "")
            proj = chunk_map.get(str(cid))
            if proj and proj["slug"] not in seen:
                seen.add(proj["slug"])
                chunks_projects.append(ChunkProject(slug=proj["slug"], title=proj["title"]))

        items.append(ChatLogDetail(
            id=str(log.id),
            session_id_short=_short_sid(log.session_id),
            query=log.query,
            response_preview=(log.response or "")[:200],
            response_full=log.response,
            chunks_projects=chunks_projects,
            response_time_ms=log.response_time_ms,
            created_at=log.created_at.isoformat(),
        ))

    return {
        "items":    [i.model_dump() for i in items],
        "total":    total,
        "limit":    limit,
        "offset":   offset,
        "has_more": offset + len(items) < total,
    }


# ─── POST /admin/revalidate-all ───────────────────────────────────────────────

@router.post("/revalidate-all")
async def revalidate_all_pages(
    _auth: AdminRequired,
    db: AsyncSession = Depends(get_db),
) -> dict:
    if not settings.NEXTJS_REVALIDATE_URL or not settings.NEXTJS_REVALIDATE_SECRET:
        return {"revalidated": 0, "errors": ["NEXTJS_REVALIDATE_URL ou SECRET non configuré"]}

    slugs = list((await db.execute(select(Project.slug))).scalars().all())
    tags  = [f"project-{slug}" for slug in slugs] + ["projects-list"]
    endpoint = f"{settings.NEXTJS_REVALIDATE_URL}/api/revalidate"
    errors: list[str] = []

    async with httpx.AsyncClient(timeout=10) as client:
        async def _revalidate(tag: str) -> bool:
            try:
                resp = await client.post(
                    endpoint,
                    json={"secret": settings.NEXTJS_REVALIDATE_SECRET, "tag": tag},
                )
                resp.raise_for_status()
                return True
            except httpx.HTTPError as exc:
                errors.append(f"{tag}: {exc}")
                return False

        results = await asyncio.gather(*[_revalidate(tag) for tag in tags])

    revalidated = sum(1 for r in results if r)
    return {"revalidated": revalidated, "errors": errors}


# ─── GET /admin/health ────────────────────────────────────────────────────────

@router.get("/health")
async def health_check(_auth: AdminRequired) -> dict:
    async def _check_database() -> bool:
        try:
            async with AsyncSessionLocal() as db:
                await db.execute(text("SELECT 1"))
            return True
        except Exception:
            return False

    async def _check_pgvector() -> bool:
        try:
            async with AsyncSessionLocal() as db:
                await db.scalar(select(func.count(ProjectChunk.id)))
            return True
        except Exception:
            return False

    async def _check_openai() -> bool:
        if not settings.OPENAI_API_KEY:
            return False
        try:
            await embedder.embed_text("health check")
            return True
        except Exception:
            return False

    async def _check_s3() -> bool:
        if not settings.AWS_ACCESS_KEY_ID or not settings.S3_BUCKET_NAME:
            return False
        try:
            await asyncio.to_thread(s3.client.head_bucket, Bucket=s3.bucket)
            return True
        except Exception:
            return False

    async def _check_nextjs() -> bool:
        if not settings.NEXTJS_REVALIDATE_URL:
            return False
        try:
            async with httpx.AsyncClient(timeout=5) as client:
                resp = await client.get(f"{settings.NEXTJS_REVALIDATE_URL}/api/health")
                return resp.status_code < 500
        except Exception:
            return False

    db_ok, pgvector_ok, openai_ok, s3_ok, nextjs_ok = await asyncio.gather(
        _check_database(),
        _check_pgvector(),
        _check_openai(),
        _check_s3(),
        _check_nextjs(),
    )

    return {
        "database": db_ok,
        "pgvector": pgvector_ok,
        "openai":   openai_ok,
        "s3":       s3_ok,
        "nextjs":   nextjs_ok,
    }


# ─── DELETE /admin/projects/{id}/images ──────────────────────────────────────

@router.delete("/projects/{project_id}/images")
async def delete_all_project_images(
    project_id: uuid.UUID,
    _auth: AdminRequired,
    db: AsyncSession = Depends(get_db),
) -> dict:
    images = list(
        (
            await db.execute(
                select(ProjectImage).where(ProjectImage.project_id == project_id)
            )
        ).scalars().all()
    )

    # Best-effort parallel S3 deletion — log failures, don't abort
    s3_tasks = [
        s3.delete_file(urlparse(img.url).path.lstrip("/"))
        for img in images
    ]
    s3_results = await asyncio.gather(*s3_tasks, return_exceptions=True)
    for img, result in zip(images, s3_results):
        if isinstance(result, Exception):
            logger.warning("S3 delete failed for %s: %s", img.url, result)

    await db.execute(delete(ProjectImage).where(ProjectImage.project_id == project_id))
    await db.commit()

    return {"deleted": len(images)}


# ─── POST /admin/projects/{id}/duplicate ─────────────────────────────────────

@router.post("/projects/{project_id}/duplicate", status_code=status.HTTP_201_CREATED)
async def duplicate_project(
    project_id: uuid.UUID,
    _auth: AdminRequired,
    db: AsyncSession = Depends(get_db),
) -> dict:
    original = await get_project_by_id(db, project_id)

    new_slug = await _unique_slug(db, f"{original.slug}-copy")

    new_project = Project(
        slug=new_slug,
        title=f"{original.title} (copie)",
        tagline=original.tagline,
        description=original.description,
        content=original.content,
        status="wip",
        cover_url=None,
        github_url=original.github_url,
        demo_url=original.demo_url,
        tags=list(original.tags),
        stack=list(original.stack),
    )
    db.add(new_project)
    await db.flush()

    new_cover_url: str | None = None
    for img in original.images:
        source_key = urlparse(img.url).path.lstrip("/")
        filename   = source_key.rsplit("/", 1)[-1]
        dest_key   = f"projects/{uuid4().hex}/{filename}"
        try:
            await s3.copy_file(source_key, dest_key)
            new_url = s3.get_public_url(dest_key)
            db.add(ProjectImage(
                project_id=new_project.id,
                url=new_url,
                alt=img.alt,
                caption=img.caption,
                sort_order=img.sort_order,
            ))
            if new_cover_url is None:
                new_cover_url = new_url
        except Exception as exc:
            logger.warning("Image copy skipped for %s: %s", source_key, exc)

    if new_cover_url:
        new_project.cover_url = new_cover_url

    await db.commit()
    logger.info("Project duplicated: %s → %s", original.slug, new_slug)

    return {"id": str(new_project.id), "slug": new_slug}


# ─── PATCH /admin/projects/{id}/status ───────────────────────────────────────

class StatusPatch(BaseModel):
    status: Literal["live", "wip", "archived"]


@router.patch("/projects/{project_id}/status")
async def patch_project_status(
    project_id: uuid.UUID,
    body: StatusPatch,
    _auth: AdminRequired,
    db: AsyncSession = Depends(get_db),
) -> dict:
    project = await get_project_by_id(db, project_id)

    old_status = project.status
    new_status = body.status

    if old_status == new_status:
        return {"id": str(project.id), "slug": project.slug, "status": new_status}

    project.status = new_status
    await db.commit()

    # Purge ISR cache whenever the project crosses the live boundary
    if old_status == "live" or new_status == "live":
        await revalidate_nextjs(project.slug)

    logger.info(
        "Project %s status changed: %s → %s", project.slug, old_status, new_status
    )
    return {"id": str(project.id), "slug": project.slug, "status": new_status}
