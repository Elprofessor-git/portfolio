import logging
import traceback
from contextlib import asynccontextmanager

import structlog
from fastapi import Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.database import get_db, init_db
from app.exceptions import (
    AdminUnauthorized,
    InvalidProjectStatus,
    ProjectNotFound,
    SlugAlreadyExists,
    admin_unauthorized_handler,
    invalid_project_status_handler,
    project_not_found_handler,
    slug_already_exists_handler,
)
from app.middleware.logging import RequestLoggingMiddleware
from app.middleware.rate_limiter import RateLimitExceeded, get_client_ip, limiter
from app.middleware.security import RequestSizeLimitMiddleware, SecurityHeadersMiddleware
from app.routers import admin, projects, rag, skills, upload
from app.utils.security_log import log_security_event


def _configure_structlog() -> None:
    level = logging.INFO if settings.ENVIRONMENT == "production" else logging.DEBUG
    logging.basicConfig(level=level, format="%(message)s")

    processors = [
        structlog.stdlib.add_log_level,
        structlog.stdlib.add_logger_name,
        structlog.processors.TimeStamper(fmt="iso"),
        structlog.processors.StackInfoRenderer(),
    ]
    if settings.ENVIRONMENT == "production":
        processors.append(structlog.processors.JSONRenderer())
    else:
        processors.append(structlog.dev.ConsoleRenderer())

    structlog.configure(
        processors=processors,
        wrapper_class=structlog.make_filtering_bound_logger(level),
        logger_factory=structlog.stdlib.LoggerFactory(),
        cache_logger_on_first_use=True,
    )


@asynccontextmanager
async def lifespan(app: FastAPI):
    _configure_structlog()
    logger = structlog.get_logger()
    try:
        settings  # force la validation au démarrage
        logger.info("config_loaded", environment=settings.ENVIRONMENT)
    except Exception as e:
        logger.error("config_error", error=str(e))
        raise SystemExit(1)
    await init_db()
    yield


app = FastAPI(
    title="Portfolio API",
    version="1.0.0",
    description="""
## Portfolio Backend API

### Endpoints disponibles

| Préfixe | Description |
|---|---|
| `/projects` | CRUD des projets et recherche plein texte |
| `/rag` | Chat RAG — recherche vectorielle + réponse OpenAI |
| `/skills` | Gestion des compétences |
| `/admin` | Routes protégées par `ADMIN_API_KEY` |

La documentation interactive est disponible sur `/docs` (hors production).
""",
    lifespan=lifespan,
    docs_url="/docs" if settings.ENVIRONMENT != "production" else None,
    redoc_url="/redoc" if settings.ENVIRONMENT != "production" else None,
)

# ── Middlewares ────────────────────────────────────────────────────────────────

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_origin_regex=settings.CORS_ORIGINS_REGEX,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "PATCH"],
    allow_headers=[
        "Content-Type",
        "Authorization",
        "X-API-Key",
        "X-Requested-With",
    ],
    expose_headers=[
        "X-RateLimit-Limit",
        "X-RateLimit-Remaining",
        "Retry-After",
        "X-Response-Time",
    ],
    max_age=600,
)

app.add_middleware(GZipMiddleware, minimum_size=1000)
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(RequestSizeLimitMiddleware)
app.add_middleware(RequestLoggingMiddleware)


# ── Admin origin guard ─────────────────────────────────────────────────────────
# Vérifie que l'origine est explicitement autorisée pour toutes les routes /admin.
# Complète le CORSMiddleware : même avec allow_credentials=True, on rejette les
# origines inconnues au niveau applicatif en production.

@app.middleware("http")
async def validate_admin_origin(request: Request, call_next):
    if request.url.path.startswith("/admin"):
        origin = request.headers.get("origin", "")
        if origin and origin not in settings.CORS_ORIGINS:
            if settings.ENVIRONMENT == "production":
                log_security_event(
                    "origin_not_allowed",
                    ip=get_client_ip(request),
                    detail=origin,
                )
                return JSONResponse(
                    {"error": "origin_not_allowed"},
                    status_code=403,
                )
    return await call_next(request)

# ── Rate limiter ──────────────────────────────────────────────────────────────

app.state.limiter = limiter


async def _rate_limit_handler(request: Request, exc: RateLimitExceeded) -> JSONResponse:
    retry_after = str(getattr(exc, "retry_after", 60))
    log_security_event(
        "rate_limit",
        ip=get_client_ip(request),
        detail=request.url.path,
    )
    return JSONResponse(
        status_code=429,
        content={
            "error":       "rate_limit_exceeded",
            "message":     "Trop de requêtes. Réessaie dans quelques instants.",
            "retry_after": retry_after,
        },
        headers={"Retry-After": retry_after},
    )


app.add_exception_handler(RateLimitExceeded, _rate_limit_handler)

# ── Exception handlers ────────────────────────────────────────────────────────

app.add_exception_handler(ProjectNotFound, project_not_found_handler)
app.add_exception_handler(SlugAlreadyExists, slug_already_exists_handler)
app.add_exception_handler(InvalidProjectStatus, invalid_project_status_handler)
app.add_exception_handler(AdminUnauthorized, admin_unauthorized_handler)

# ── Routers ────────────────────────────────────────────────────────────────────

app.include_router(projects.router)
app.include_router(rag.router)
app.include_router(admin.router, prefix="/admin")
app.include_router(skills.router)
app.include_router(upload.router)

# ── Root ───────────────────────────────────────────────────────────────────────


@app.get("/health", tags=["monitoring"])
async def health_check(db: AsyncSession = Depends(get_db)) -> JSONResponse:
    checks: dict[str, object] = {}

    # DB check
    try:
        await db.execute(text("SELECT 1"))
        checks["database"] = "ok"
    except Exception:
        checks["database"] = "error"

    # pgvector check
    try:
        result = await db.execute(text("SELECT COUNT(*) FROM project_chunks"))
        checks["pgvector"] = f"ok ({result.scalar()} chunks)"
    except Exception:
        checks["pgvector"] = "error"

    # Config check
    checks["environment"]       = settings.ENVIRONMENT
    checks["openai_configured"] = bool(settings.OPENAI_API_KEY)
    checks["storage_configured"] = bool(
        settings.SUPABASE_URL and settings.SUPABASE_SERVICE_ROLE_KEY
    )

    status = "healthy" if all(
        v == "ok" or (isinstance(v, str) and v.startswith("ok"))
        for k, v in checks.items()
        if k in ("database", "pgvector")
    ) else "degraded"

    return JSONResponse(
        content={"status": status, "checks": checks, "version": "1.0.0"},
        status_code=200 if status == "healthy" else 503,
    )


@app.get("/", tags=["Root"])
async def root():
    return {"status": "ok", "env": settings.ENVIRONMENT}


# ── Global exception handler ───────────────────────────────────────────────────


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    structlog.get_logger().error(
        "unhandled_exception",
        method=request.method,
        path=request.url.path,
        error=traceback.format_exc(),
    )
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error"},
    )
