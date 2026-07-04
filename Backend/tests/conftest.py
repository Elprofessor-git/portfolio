# ── Patch PostgreSQL-specific types BEFORE any app import ─────────────────────
# conftest.py is loaded by pytest before test modules, so these patches are
# in place when the ORM model files do `from sqlalchemy import ARRAY` etc.

import uuid as _uuid
import sqlalchemy as _sa
import sqlalchemy.dialects.postgresql as _pg


class _UUIDStr(_sa.TypeDecorator):
    """Store UUID as VARCHAR(36) for SQLite."""
    impl = _sa.String(36)
    cache_ok = True

    def process_bind_param(self, value, dialect):
        return str(value) if value is not None else None

    def process_result_value(self, value, dialect):
        return _uuid.UUID(value) if value else None


_sa.ARRAY = lambda *args, **kw: _sa.JSON()   # ARRAY → JSON
_pg.JSONB  = _sa.JSON                         # JSONB  → JSON
_pg.UUID   = lambda as_uuid=False: _UUIDStr() # UUID   → VARCHAR(36)

try:                                           # pgvector.Vector → Text
    import pgvector.sqlalchemy as _pv
    _pv.Vector = lambda dim=None: _sa.Text()
except Exception:
    pass

# ── Standard imports (after patches) ─────────────────────────────────────────

import pytest
import pytest_asyncio


def pytest_configure(config: pytest.Config) -> None:
    config.addinivalue_line(
        "markers",
        "integration: requires a live PostgreSQL database (skipped in unit-only CI)",
    )
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

import app.main as _app_module
from app.config import settings
from app.database import Base, get_db
from app.main import app
from app.services.retriever import RetrievedChunk

ADMIN_KEY     = "test-admin-key"
ADMIN_HEADERS = {"X-API-Key": ADMIN_KEY}

_PROJECT_A_ID = _uuid.UUID("aaaaaaaa-0000-0000-0000-000000000000")
_PROJECT_B_ID = _uuid.UUID("bbbbbbbb-0000-0000-0000-000000000000")


@pytest.fixture
def sample_chunks() -> list[RetrievedChunk]:
    """Four chunks used across deduplicate and retriever unit tests.

    Layout:
      - Project A / section "intro"  → scores 0.9 (best) and 0.7 (duplicate)
      - Project A / section "archi"  → score 0.8
      - Project B / section "intro"  → score 0.6
    """
    return [
        RetrievedChunk(
            chunk_id=_uuid.uuid4(),
            chunk_text="FastAPI est un framework moderne.",
            score=0.9,
            project_id=_PROJECT_A_ID,
            project_title="Projet A",
            project_slug="projet-a",
            metadata={"section": "intro"},
        ),
        RetrievedChunk(
            chunk_id=_uuid.uuid4(),
            chunk_text="FastAPI gère les routes REST.",
            score=0.7,
            project_id=_PROJECT_A_ID,
            project_title="Projet A",
            project_slug="projet-a",
            metadata={"section": "intro"},
        ),
        RetrievedChunk(
            chunk_id=_uuid.uuid4(),
            chunk_text="L'architecture suit le pattern repository.",
            score=0.8,
            project_id=_PROJECT_A_ID,
            project_title="Projet A",
            project_slug="projet-a",
            metadata={"section": "archi"},
        ),
        RetrievedChunk(
            chunk_id=_uuid.uuid4(),
            chunk_text="Le dashboard affiche des métriques en temps réel.",
            score=0.6,
            project_id=_PROJECT_B_ID,
            project_title="Projet B",
            project_slug="projet-b",
            metadata={"section": "intro"},
        ),
    ]

PROJECT_PAYLOAD = {
    "title": "Mon super projet",
    "tagline": "Un tagline sympa",
    "status": "wip",
    "tags": ["python", "fastapi"],
    "stack": [{"name": "FastAPI", "category": "backend", "icon": "fastapi"}],
}


def _test_db_url() -> str:
    """Unique named in-memory SQLite database per fixture call."""
    name = _uuid.uuid4().hex
    return f"sqlite+aiosqlite:///file:{name}?mode=memory&cache=shared&uri=true"


@pytest_asyncio.fixture
async def client(monkeypatch):
    monkeypatch.setattr(settings, "ADMIN_API_KEY", ADMIN_KEY)

    engine = create_async_engine(_test_db_url(), echo=False)

    # Create tables directly on the test engine BEFORE the lifespan starts,
    # then make init_db a no-op so it never touches the real PostgreSQL server.
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async def _noop_init_db() -> None:
        pass

    monkeypatch.setattr(_app_module, "init_db", _noop_init_db)

    TestSession = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async def _override_get_db():
        async with TestSession() as session:
            yield session

    app.dependency_overrides[get_db] = _override_get_db

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        yield ac

    app.dependency_overrides.clear()
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    await engine.dispose()
