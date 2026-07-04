import logging
import time

from fastapi import APIRouter, Depends, Header, HTTPException, Query, Request, status
from fastapi.responses import StreamingResponse
from sqlalchemy import desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.database import get_db
from app.dependencies import AdminRequired, RagKeyRequired
from app.middleware.rate_limiter import get_client_ip, limiter
from app.models.chat_log import ChatLog
from app.utils.sanitize import sanitize_query
from app.models.project_chunk import ProjectChunk
from app.schemas.chat import (
    ChatLogCreate,
    ChatLogResponse,
    ChatRequest,
    SearchDebugResponse,
    SearchChunkResult,
    SearchRequest,
    SearchStrategy,
)
from app.services.embedder import embedder
from app.services.llm import llm
from app.services.prompt_builder import prompt_builder
from app.services.retriever import retriever

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/rag", tags=["RAG"])


async def _optional_rag_key(
    x_api_key: str | None = Header(default=None, alias="X-API-Key"),
) -> None:
    """Public endpoint — key optional. If provided, it must match RAG_API_KEY."""
    if (
        x_api_key is not None
        and settings.RAG_API_KEY
        and x_api_key != settings.RAG_API_KEY
    ):
        raise HTTPException(status_code=403, detail="Clé API invalide")


# ─── POST /rag/query ─────────────────────────────────────────────────────────

_SSE_HEADERS = {
    "Cache-Control": "no-cache",
    "X-Accel-Buffering": "no",
    "Connection": "keep-alive",
}


@router.post("/query")
@limiter.limit("10/minute;50/hour;200/day")
async def rag_query(
    request: Request,
    payload: ChatRequest,
    _auth: None = Depends(_optional_rag_key),
    db: AsyncSession = Depends(get_db),
) -> StreamingResponse:
    try:
        query = sanitize_query(payload.query, ip=get_client_ip(request))
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc))
    query_embedding = await embedder.embed_query(query)

    chunks = await retriever.retrieve(query_embedding, db)
    chunks = retriever.deduplicate(chunks)

    messages, sources = prompt_builder.build_messages(
        query, chunks, payload.history
    )

    return StreamingResponse(
        llm.stream_response(messages, sources),
        media_type="text/event-stream",
        headers=_SSE_HEADERS,
    )


# ─── POST /rag/search ────────────────────────────────────────────────────────

@router.post("/search", response_model=SearchDebugResponse)
async def rag_search(
    payload: SearchRequest,
    _auth: AdminRequired,
    db: AsyncSession = Depends(get_db),
) -> SearchDebugResponse:
    """
    Debug endpoint : exécute la recherche vectorielle brute et retourne les
    chunks avec leurs scores. Visible dans /docs pour calibrer SCORE_THRESHOLD
    et EF_SEARCH sans passer par le ChatWidget.
    """
    t_start = time.perf_counter()

    t0 = time.perf_counter()
    query_embedding = await embedder.embed_query(payload.query)
    embed_time_ms = (time.perf_counter() - t0) * 1000

    t0 = time.perf_counter()
    match payload.strategy:
        case SearchStrategy.basic:
            chunks = await retriever.retrieve(
                query_embedding, db, payload.top_k, payload.threshold
            )
        case SearchStrategy.hybrid:
            chunks = await retriever.retrieve_hybrid(
                query_embedding, payload.query, db, payload.top_k
            )
            chunks = [c for c in chunks if c.score >= payload.threshold]
        case SearchStrategy.project:
            chunks = await retriever.retrieve_in_project(
                query_embedding, payload.project_slug, db, payload.top_k, payload.threshold  # type: ignore[arg-type]
            )
    search_time_ms = (time.perf_counter() - t0) * 1000

    chunks = retriever.deduplicate(chunks)
    total_time_ms = (time.perf_counter() - t_start) * 1000

    return SearchDebugResponse(
        query=payload.query,
        strategy=payload.strategy,
        embedding_dim=len(query_embedding),
        chunks_found=len(chunks),
        embed_time_ms=round(embed_time_ms, 2),
        search_time_ms=round(search_time_ms, 2),
        total_time_ms=round(total_time_ms, 2),
        chunks=[
            SearchChunkResult(
                rank=i + 1,
                score=round(chunk.score, 4),
                project_title=chunk.project_title,
                project_slug=chunk.project_slug,
                section=chunk.metadata.get("section"),
                text_preview=chunk.chunk_text[:200],
                char_count=len(chunk.chunk_text),
            )
            for i, chunk in enumerate(chunks)
        ],
    )


# ─── GET /rag/health ──────────────────────────────────────────────────────────

@router.get("/health")
async def rag_health(db: AsyncSession = Depends(get_db)) -> dict:
    openai_ok = False
    try:
        await embedder.embed_text("test")
        openai_ok = True
    except Exception as exc:
        logger.warning("OpenAI health check failed: %s", exc)

    chunks_count: int = await db.scalar(select(func.count()).select_from(ProjectChunk)) or 0

    return {
        "openai": openai_ok,
        "pgvector": chunks_count > 0,
        "chunks_count": chunks_count,
    }


# ─── POST /rag/log ────────────────────────────────────────────────────────────

@router.post("/log", status_code=201)
async def log_chat(
    payload: ChatLogCreate,
    _auth: RagKeyRequired,
    db: AsyncSession = Depends(get_db),
) -> dict[str, str]:
    """
    Persist one completed chat exchange.
    Called fire-and-forget by the Next.js /api/chat route after the stream ends.
    """
    log = ChatLog(
        session_id=payload.session_id,
        query=payload.query,
        response=payload.response,
        chunks_used=payload.chunks_used,
        response_time_ms=payload.response_time_ms,
    )
    db.add(log)
    await db.commit()
    await db.refresh(log)
    return {"id": str(log.id)}


# ─── GET /rag/history/{session_id} ───────────────────────────────────────────

@router.get("/history/{session_id}", response_model=list[ChatLogResponse])
async def get_history(
    session_id: str,
    limit: int = Query(default=20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
) -> list[ChatLogResponse]:
    """
    Return the N most recent exchanges for a given session.
    Public — the opaque session_id acts as the access token.
    """
    result = await db.execute(
        select(ChatLog)
        .where(ChatLog.session_id == session_id)
        .order_by(desc(ChatLog.created_at))
        .limit(limit)
    )
    logs = result.scalars().all()
    return [
        ChatLogResponse(
            id=log.id,
            query=log.query,
            response=log.response,
            created_at=log.created_at,
            sources=log.chunks_used or [],
        )
        for log in logs
    ]
