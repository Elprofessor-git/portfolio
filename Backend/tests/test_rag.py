"""
RAG pipeline tests — all OpenAI calls are mocked, no credits consumed.
"""

import json
import uuid
from unittest.mock import AsyncMock, MagicMock

import pytest
from httpx import AsyncClient

from app.services.chunker import ChunkerService
from app.services.embedder import embedder
from app.services.prompt_builder import prompt_builder
from app.services.retriever import RetrievedChunk, RetrieverService, retriever
from tests.conftest import PROJECT_PAYLOAD


# ── Helpers ────────────────────────────────────────────────────────────────────

class _FakeProject:
    def __init__(self, content: str = "", title: str = "Test", slug: str = "test",
                 description: str = "desc", status: str = "live",
                 tags: list | None = None, stack: list | None = None):
        self.title = title
        self.slug = slug
        self.description = description
        self.content = content
        self.status = status
        self.tags = tags or ["python", "fastapi"]
        self.stack = stack or [{"name": "FastAPI"}, {"name": "PostgreSQL"}]


def _fake_chunk(text: str = "contenu de test", score: float = 0.9,
                section: str = "intro", title: str = "Projet Test",
                slug: str = "projet-test") -> RetrievedChunk:
    return RetrievedChunk(
        chunk_id=uuid.uuid4(),
        chunk_text=text,
        score=score,
        project_id=uuid.uuid4(),
        project_title=title,
        project_slug=slug,
        metadata={"section": section},
    )


def _fake_embedding(dims: int = 1536) -> list[float]:
    return [0.1] * dims


def _db_row(
    score: float,
    project_id: uuid.UUID | None = None,
    project_slug: str = "projet-test",
    project_title: str = "Projet Test",
    chunk_text: str = "contenu de chunk",
    section: str = "intro",
) -> dict:
    """Simulates one row returned by result.mappings().all()."""
    return {
        "chunk_id": uuid.uuid4(),
        "chunk_text": chunk_text,
        "score": score,
        "project_id": project_id or uuid.uuid4(),
        "project_title": project_title,
        "project_slug": project_slug,
        "metadata": {"section": section},
    }


def _mock_db(rows: list[dict]) -> AsyncMock:
    """AsyncSession mock whose execute() returns the given rows."""
    mock_result = MagicMock()
    mock_result.mappings.return_value.all.return_value = rows
    db = AsyncMock()
    db.execute.return_value = mock_result
    return db


def _mock_embed_response(mocker, embedding: list[float] | None = None) -> AsyncMock:
    """Return a mock for client.embeddings.create that yields one embedding."""
    vec = embedding or _fake_embedding()
    mock_data = MagicMock()
    mock_data.embedding = vec
    response = MagicMock()
    response.data = [mock_data]
    return AsyncMock(return_value=response)


# ── 1. test_chunker_basic ─────────────────────────────────────────────────────

async def test_chunker_basic():
    content = """\
## Architecture

FastAPI gère les requêtes HTTP. Le pattern repository isole SQLAlchemy.
Les services métier sont injectés via Depends().

## Stack technique

Python 3.12, FastAPI, SQLAlchemy 2.0, Alembic, pgvector.
Next.js 14 App Router côté frontend avec Tailwind CSS.

## Déploiement

Docker Compose en développement, Kubernetes en production.
CI/CD via GitHub Actions avec push automatique sur Docker Hub.
"""
    project = _FakeProject(content=content, title="Portfolio")
    svc = ChunkerService()
    chunks = svc.chunk_project(project)

    assert len(chunks) >= 4, f"Attendu ≥4 chunks (1 metadata + 3 sections), obtenu {len(chunks)}"
    assert all(c.chunk_text.strip() for c in chunks), "Tous les chunks doivent avoir du texte"
    assert [c.chunk_index for c in chunks] == list(range(len(chunks))), "chunk_index non séquentiel"

    # Le chunk metadata est toujours le premier
    assert chunks[0].metadata["section"] == "metadata"
    assert chunks[0].metadata["heading"] is None

    # Les sections ont leur slug et titre
    section_chunks = chunks[1:]
    for c in section_chunks:
        assert "project_title" in c.metadata
        assert "project_slug" in c.metadata


# ── 2. test_chunker_long_section ─────────────────────────────────────────────

async def test_chunker_long_section():
    # Paragraphes courts (~20 tokens chacun) → plusieurs tiennent dans CHUNK_OVERLAP
    para = "Ce paragraphe décrit une fonctionnalité technique précise du projet."  # ~15 tokens
    # 30 paragraphes × ~15 tokens ≈ 450 tokens > CHUNK_SIZE=400 → découpé
    long_section = "\n\n".join(f"[P{i:02d}] {para}" for i in range(30))
    content = f"## Section longue\n\n{long_section}"

    svc = ChunkerService()
    chunks = svc.chunk_project(_FakeProject(content=content))

    section_chunks = [c for c in chunks if c.metadata.get("section") == "Section longue"]
    assert len(section_chunks) > 1, "La section longue doit être découpée en plusieurs chunks"

    # Vérifie le chevauchement : le dernier paragraphe du chunk N
    # doit apparaître dans le chunk N+1
    for i in range(len(section_chunks) - 1):
        # Retire le heading préfixé puis récupère les paragraphes
        parts = section_chunks[i].chunk_text.split("\n\n")
        last_para = parts[-1].strip()
        next_text = section_chunks[i + 1].chunk_text
        assert last_para in next_text, (
            f"Pas de chevauchement entre chunk {i} et {i+1}\n"
            f"Dernier para chunk {i}: {last_para!r}\n"
            f"Début chunk {i+1}: {next_text[:120]!r}"
        )


# ── 3. test_embedder_mocked ───────────────────────────────────────────────────

async def test_embedder_mocked(mocker):
    fake_vec = _fake_embedding()
    mock_create = _mock_embed_response(mocker, fake_vec)
    mocker.patch.object(embedder.client.embeddings, "create", mock_create)

    # embed_text retourne bien 1536 floats
    result = await embedder.embed_text("Un projet FastAPI avec pgvector")
    assert isinstance(result, list)
    assert len(result) == 1536
    assert all(isinstance(x, float) for x in result)

    # embed_query préfixe avec "query: "
    mock_create.reset_mock()
    await embedder.embed_query("quel est ton stack ?")
    call_input = mock_create.call_args.kwargs.get("input") or mock_create.call_args.args[0]
    assert call_input.startswith("query: "), f"Préfixe manquant, reçu: {call_input!r}"


# ── 4. test_embedder_retry ────────────────────────────────────────────────────

async def test_embedder_retry(mocker):
    # Supprime les délais d'attente tenacity pour accélérer le test
    mocker.patch("asyncio.sleep", new_callable=AsyncMock)

    fake_vec = _fake_embedding()
    mock_response = MagicMock()
    mock_response.data = [MagicMock(embedding=fake_vec)]

    # Échoue 2 fois, réussit à la 3e tentative
    mock_create = AsyncMock(side_effect=[
        Exception("OpenAI timeout #1"),
        Exception("OpenAI timeout #2"),
        mock_response,
    ])
    mocker.patch.object(embedder.client.embeddings, "create", mock_create)

    result = await embedder.embed_text("test retry")
    assert result == fake_vec, "Doit retourner l'embedding après les retries"
    assert mock_create.call_count == 3, f"Attendu 3 tentatives, obtenu {mock_create.call_count}"


# ── 5. test_retriever_mocked ──────────────────────────────────────────────────

async def test_retriever_mocked(mocker):
    pid = uuid.uuid4()
    above_threshold = [
        {
            "chunk_id": uuid.uuid4(), "chunk_text": "Architecture FastAPI",
            "score": 0.92, "project_id": pid,
            "project_title": "Portfolio RAG", "project_slug": "portfolio-rag",
            "metadata": {"section": "Architecture"},
        },
        {
            "chunk_id": uuid.uuid4(), "chunk_text": "Stack technique Python",
            "score": 0.75, "project_id": pid,
            "project_title": "Portfolio RAG", "project_slug": "portfolio-rag",
            "metadata": {"section": "Stack"},
        },
        {
            "chunk_id": uuid.uuid4(), "chunk_text": "Déploiement Docker",
            "score": 0.60, "project_id": uuid.uuid4(),
            "project_title": "DevOps Dashboard", "project_slug": "devops-dashboard",
            "metadata": {"section": "Déploiement"},
        },
    ]

    mock_result = MagicMock()
    mock_result.mappings.return_value.all.return_value = above_threshold
    mock_db = AsyncMock()
    mock_db.execute.return_value = mock_result

    svc = RetrieverService()
    chunks = await svc.retrieve(_fake_embedding(), mock_db, top_k=5)

    # Tous les chunks retournés sont des RetrievedChunk bien formés
    assert len(chunks) == 3
    assert all(isinstance(c, RetrievedChunk) for c in chunks)
    assert [c.score for c in chunks] == [0.92, 0.75, 0.60]

    # Le threshold est bien passé en paramètre SQL (pas filtré en Python)
    call_params = mock_db.execute.call_args.args[1]
    assert call_params["threshold"] == RetrieverService.SCORE_THRESHOLD
    assert call_params["top_k"] == 5

    # retrieve_in_project passe bien le slug en paramètre SQL
    mock_result2 = MagicMock()
    mock_result2.mappings.return_value.all.return_value = []
    mock_db.execute.return_value = mock_result2

    await svc.retrieve_in_project(_fake_embedding(), "portfolio-rag", mock_db)
    call_params2 = mock_db.execute.call_args.args[1]
    assert "slug" in call_params2
    assert call_params2["slug"] == "portfolio-rag"


# ── 6. test_prompt_builder ────────────────────────────────────────────────────

async def test_prompt_builder():
    chunks = [
        _fake_chunk("FastAPI gère les routes REST.", section="Architecture",
                    title="Portfolio RAG", slug="portfolio-rag"),
        _fake_chunk("Stripe Checkout pour les paiements.", section="Paiement",
                    title="E-commerce Django", slug="ecommerce-django"),
        _fake_chunk("pgvector stocke les embeddings.", section="Base de données",
                    title="Portfolio RAG", slug="portfolio-rag"),
    ]
    history = [
        {"role": "user", "content": "Bonjour"},
        {"role": "assistant", "content": "Bonjour, je suis là pour vous aider !"},
    ]

    messages, sources = prompt_builder.build_messages(
        "Quel framework backend utilises-tu ?", chunks, history
    )

    # System prompt en premier avec le bon contenu
    assert messages[0]["role"] == "system"
    assert "assistant personnel" in messages[0]["content"]

    # Message user contient le contexte RAG
    user_msg = messages[-1]["content"]
    assert "CONTEXTE DISPONIBLE" in user_msg
    assert "Portfolio RAG" in user_msg
    assert "E-commerce Django" in user_msg
    assert "QUESTION" in user_msg

    # Historique inclus (max 4 messages)
    roles = [m["role"] for m in messages]
    assert "user" in roles and "assistant" in roles

    # Sources bien formées et dédupliquées par slug
    assert isinstance(sources, list)
    slugs = [s["slug"] for s in sources]
    assert len(slugs) == len(set(slugs)), "Sources en double par slug"
    assert all("title" in s and "slug" in s for s in sources)
    assert len(sources) == 2  # portfolio-rag apparaît 2x mais dédupliqué


# ── 7. test_rag_endpoint_mocked ───────────────────────────────────────────────

async def test_rag_endpoint_mocked(client: AsyncClient, mocker):
    fake_sources = [{"title": "Portfolio RAG", "slug": "portfolio-rag"}]
    fake_messages = [{"role": "system", "content": "..."}]

    # Mock tout le pipeline sans toucher à la DB ni à OpenAI
    mocker.patch("app.routers.rag.embedder.embed_query",
                 AsyncMock(return_value=_fake_embedding()))
    mocker.patch("app.routers.rag.retriever.retrieve",
                 AsyncMock(return_value=[_fake_chunk()]))
    mocker.patch("app.routers.rag.retriever.deduplicate",
                 MagicMock(return_value=[_fake_chunk()]))
    mocker.patch("app.routers.rag.prompt_builder.build_messages",
                 return_value=(fake_messages, fake_sources))

    async def _fake_stream(messages, sources):
        yield f"data: {json.dumps({'type': 'sources', 'sources': sources})}\n\n"
        yield f"data: {json.dumps({'type': 'token', 'token': 'Bonjour'})}\n\n"
        yield f"data: {json.dumps({'type': 'token', 'token': ' !'})}\n\n"
        yield f"data: {json.dumps({'type': 'done'})}\n\n"

    mocker.patch("app.routers.rag.llm.stream_response", new=_fake_stream)

    resp = await client.post(
        "/rag/query",
        json={"query": "Quel est ton stack ?", "session_id": "test-session"},
    )

    assert resp.status_code == 200
    assert "text/event-stream" in resp.headers["content-type"]

    # Parse les événements SSE
    events = []
    for line in resp.content.decode().splitlines():
        if line.startswith("data: "):
            events.append(json.loads(line[len("data: "):]))

    types = [e["type"] for e in events]
    assert types[0] == "sources", f"Premier event doit être 'sources', obtenu: {types}"
    assert "token" in types, "Doit contenir au moins un event 'token'"
    assert types[-1] == "done", f"Dernier event doit être 'done', obtenu: {types}"

    # Vérification du contenu du stream
    tokens = "".join(e["token"] for e in events if e["type"] == "token")
    assert tokens == "Bonjour !"

    sources_event = events[0]["sources"]
    assert sources_event == fake_sources


# ── 8. test_retrieve_returns_sorted_by_score ─────────────────────────────────
# SQL trie par distance croissante (= score décroissant).
# Le mock simule les lignes telles que PostgreSQL les retourne : déjà triées.
# Le test vérifie que retrieve() préserve cet ordre sans le mélanger.

async def test_retrieve_returns_sorted_by_score():
    pid = uuid.uuid4()
    rows = [
        _db_row(score=0.8, project_id=pid, section="archi"),
        _db_row(score=0.7, project_id=pid, section="stack"),
        _db_row(score=0.6, project_id=pid, section="deploy"),
    ]
    svc = RetrieverService()
    chunks = await svc.retrieve(_fake_embedding(), _mock_db(rows))

    assert len(chunks) == 3
    assert [c.score for c in chunks] == [0.8, 0.7, 0.6], (
        "retrieve() doit préserver l'ordre renvoyé par la DB (score décroissant)"
    )
    assert all(isinstance(c, RetrievedChunk) for c in chunks)


# ── 9. test_retrieve_filters_below_threshold ─────────────────────────────────
# Le filtrage est dans la clause SQL WHERE. Le test vérifie :
#   a) que le threshold est bien transmis comme paramètre SQL lié (pas f-string)
#   b) que retrieve() renvoie exactement ce que la DB retourne après filtrage

async def test_retrieve_filters_below_threshold():
    # Simule la DB après filtrage SQL : seuls les chunks >= 0.35 remontent
    rows_above = [
        _db_row(score=0.8),
        _db_row(score=0.6),
    ]
    db = _mock_db(rows_above)
    svc = RetrieverService()
    chunks = await svc.retrieve(_fake_embedding(), db, threshold=0.35)

    # Seuls les 2 chunks au-dessus du seuil sont retournés
    assert len(chunks) == 2
    assert all(c.score >= 0.35 for c in chunks)

    # Le threshold est passé en paramètre lié SQL (pas interpolé dans la query)
    call_params = db.execute.call_args.args[1]
    assert call_params["threshold"] == 0.35

    # Sans threshold explicite → utilise la constante de classe
    db2 = _mock_db(rows_above)
    await svc.retrieve(_fake_embedding(), db2)
    assert db2.execute.call_args.args[1]["threshold"] == RetrieverService.SCORE_THRESHOLD


# ── 10. test_deduplicate_keeps_best_per_section ───────────────────────────────

def test_deduplicate_keeps_best_per_section(sample_chunks):
    svc = RetrieverService()
    result = svc.deduplicate(sample_chunks)

    # 3 clés (project_id, section) distinctes → 3 chunks retenus
    assert len(result) == 3

    scores = [c.score for c in result]
    # Le chunk 0.7 (doublon de "intro" projet A) est exclu
    assert 0.7 not in scores
    assert 0.9 in scores
    assert 0.8 in scores
    assert 0.6 in scores

    # Résultat trié par score décroissant
    assert scores == sorted(scores, reverse=True)

    # Clés (project_id, section) toutes uniques
    keys = [(c.project_id, c.metadata.get("section")) for c in result]
    assert len(keys) == len(set(keys))


# ── 11. test_retrieve_empty_when_no_chunks ────────────────────────────────────

async def test_retrieve_empty_when_no_chunks():
    db = _mock_db([])
    svc = RetrieverService()

    chunks = await svc.retrieve(_fake_embedding(), db)
    assert chunks == []

    chunks_ip = await svc.retrieve_in_project(_fake_embedding(), "inexistant", db)
    assert chunks_ip == []

    chunks_h = await svc.retrieve_hybrid(_fake_embedding(), "rien", db)
    assert chunks_h == []


# ── 12. test_retrieve_hybrid_combines_scores ─────────────────────────────────
# Vérifie que la requête SQL utilise bien la formule de pondération et que
# query_text est transmis comme paramètre lié (injection impossible).

async def test_retrieve_hybrid_combines_scores():
    # Score attendu = 0.7 * 0.8 + 0.3 * 0.5 = 0.71
    expected_score = 0.7 * 0.8 + 0.3 * 0.5
    rows = [_db_row(score=expected_score, section="intro")]
    db = _mock_db(rows)
    svc = RetrieverService()

    chunks = await svc.retrieve_hybrid(
        _fake_embedding(), "projets FastAPI", db, top_k=5
    )

    assert len(chunks) == 1
    assert abs(chunks[0].score - expected_score) < 0.001

    # La formule est dans le texte SQL (protection contre une régression silencieuse)
    sql_text = str(db.execute.call_args.args[0])
    assert "0.7 *" in sql_text,       "Poids vecteur manquant dans la requête hybride"
    assert "ts_rank" in sql_text,     "ts_rank manquant dans la requête hybride"
    assert "plainto_tsquery" in sql_text
    assert "0.3 *" in sql_text,       "Poids FTS manquant dans la requête hybride"

    # query_text est passé comme paramètre lié (pas interpolé dans le SQL)
    call_params = db.execute.call_args.args[1]
    assert "query_text" in call_params
    assert call_params["query_text"] == "projets FastAPI"


# ── 13. test_hnsw_index_exists ───────────────────────────────────────────────
# Test d'intégration : nécessite une base PostgreSQL avec les migrations.
# Lance avec : pytest -m integration

@pytest.mark.integration
async def test_hnsw_index_exists():
    from sqlalchemy import text as sa_text
    from app.database import engine

    async with engine.begin() as conn:
        result = await conn.execute(sa_text(
            "SELECT indexname FROM pg_indexes "
            "WHERE tablename = 'project_chunks' "
            "  AND indexname = 'idx_chunks_embedding_hnsw'"
        ))
        rows = result.fetchall()

    assert len(rows) == 1, (
        "L'index HNSW 'idx_chunks_embedding_hnsw' est absent. "
        "Lance `make migrate` pour appliquer les migrations."
    )


# ── 14. test_score_threshold_calibration ─────────────────────────────────────
# Test purement mathématique (pas de DB).
# En dimension 1536, deux vecteurs unitaires aléatoires ont une similarité
# cosinus ≈ N(0, 1/sqrt(1536)) ≈ N(0, 0.026). La quasi-totalité des vecteurs
# aléatoires est donc en dessous du seuil 0.35, ce qui valide que le seuil
# par défaut n'est pas trop permissif pour du bruit.

def test_score_threshold_calibration():
    import random

    random.seed(42)
    dims = 1536
    threshold = RetrieverService.SCORE_THRESHOLD  # 0.35

    def _unit_vec() -> list[float]:
        v = [random.gauss(0, 1) for _ in range(dims)]
        norm = sum(x * x for x in v) ** 0.5
        return [x / norm for x in v]

    def _cosine(a: list[float], b: list[float]) -> float:
        return sum(x * y for x, y in zip(a, b))  # unit vectors → dot = cosine

    query = _unit_vec()
    chunk_vecs = [_unit_vec() for _ in range(10)]
    scores = [_cosine(query, v) for v in chunk_vecs]

    excluded = [s for s in scores if s < threshold]
    pct_excluded = len(excluded) / len(scores)

    # En dim 1536, l'espérance est ~0.0 avec σ ≈ 0.026 → quasi tous < 0.35
    assert pct_excluded >= 0.8, (
        f"Attendu ≥ 80% des vecteurs aléatoires exclus par threshold={threshold}, "
        f"obtenu {pct_excluded:.0%} (scores: {[round(s, 3) for s in sorted(scores, reverse=True)]})"
    )

    # Un vecteur quasi-identique à la requête doit passer le seuil
    noise = [random.gauss(0, 0.005) for _ in range(dims)]
    similar = [q + n for q, n in zip(query, noise)]
    norm = sum(x * x for x in similar) ** 0.5
    similar = [x / norm for x in similar]
    sim = _cosine(query, similar)
    assert sim >= threshold, (
        f"Un vecteur proche de la requête devrait dépasser {threshold}, sim={sim:.4f}"
    )
