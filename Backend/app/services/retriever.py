import uuid
from dataclasses import dataclass, field

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession


@dataclass
class RetrievedChunk:
    chunk_id: uuid.UUID
    chunk_text: str
    score: float
    project_id: uuid.UUID
    project_title: str
    project_slug: str
    metadata: dict = field(default_factory=dict)


def _vec_str(vec: list[float]) -> str:
    return "[" + ",".join(str(x) for x in vec) + "]"


class RetrieverService:
    TOP_K           = 5
    SCORE_THRESHOLD = 0.35
    EF_SEARCH       = 40

    def _row_to_chunk(self, row) -> RetrievedChunk:
        return RetrievedChunk(
            chunk_id=row["chunk_id"],
            chunk_text=row["chunk_text"],
            score=float(row["score"]),
            project_id=row["project_id"],
            project_title=row["project_title"],
            project_slug=row["project_slug"],
            metadata=row["metadata"] or {},
        )

    # ── 1. Recherche de base (pipeline RAG) ──────────────────────────────────

    async def retrieve(
        self,
        query_embedding: list[float],
        db: AsyncSession,
        top_k: int = TOP_K,
        threshold: float | None = None,
    ) -> list[RetrievedChunk]:
        await db.execute(text(f"SET hnsw.ef_search = {self.EF_SEARCH}"))
        vec = _vec_str(query_embedding)
        result = await db.execute(
            text("""
                SELECT
                    pc.id          AS chunk_id,
                    pc.chunk_text,
                    pc.metadata,
                    pc.project_id,
                    p.title        AS project_title,
                    p.slug         AS project_slug,
                    1 - (pc.embedding <=> CAST(:vec AS vector(1536))) AS score
                FROM project_chunks pc
                JOIN projects p ON p.id = pc.project_id
                WHERE p.status = 'live'
                  AND pc.embedding IS NOT NULL
                  AND 1 - (pc.embedding <=> CAST(:vec AS vector(1536))) >= :threshold
                ORDER BY pc.embedding <=> CAST(:vec AS vector(1536))
                LIMIT :top_k
            """),
            {
                "vec": vec,
                "threshold": threshold if threshold is not None else self.SCORE_THRESHOLD,
                "top_k": top_k,
            },
        )
        return [self._row_to_chunk(r) for r in result.mappings().all()]

    # ── 2. Recherche dans un projet spécifique ───────────────────────────────
    # Utilisé quand le visiteur est sur une page projet et pose une question
    # dans le ChatWidget — réduit le contexte au projet courant.

    async def retrieve_in_project(
        self,
        query_embedding: list[float],
        project_slug: str,
        db: AsyncSession,
        top_k: int = TOP_K,
        threshold: float | None = None,
    ) -> list[RetrievedChunk]:
        await db.execute(text(f"SET hnsw.ef_search = {self.EF_SEARCH}"))
        vec = _vec_str(query_embedding)
        result = await db.execute(
            text("""
                SELECT
                    pc.id          AS chunk_id,
                    pc.chunk_text,
                    pc.metadata,
                    pc.project_id,
                    p.title        AS project_title,
                    p.slug         AS project_slug,
                    1 - (pc.embedding <=> CAST(:vec AS vector(1536))) AS score
                FROM project_chunks pc
                JOIN projects p ON p.id = pc.project_id
                WHERE p.status = 'live'
                  AND p.slug = :slug
                  AND pc.embedding IS NOT NULL
                  AND 1 - (pc.embedding <=> CAST(:vec AS vector(1536))) >= :threshold
                ORDER BY pc.embedding <=> CAST(:vec AS vector(1536))
                LIMIT :top_k
            """),
            {
                "vec": vec,
                "slug": project_slug,
                "threshold": threshold if threshold is not None else self.SCORE_THRESHOLD,
                "top_k": top_k,
            },
        )
        return [self._row_to_chunk(r) for r in result.mappings().all()]

    # ── 3. Recherche hybride (vecteur + full-text) ───────────────────────────
    # Score final = 0.7 × vector_score + 0.3 × fts_score.
    # Meilleur que retrieve() quand la requête contient des noms propres exacts
    # (ex: "le projet MongoRAG") que le vecteur seul ne capte pas.

    async def retrieve_hybrid(
        self,
        query_embedding: list[float],
        query_text: str,
        db: AsyncSession,
        top_k: int = TOP_K,
    ) -> list[RetrievedChunk]:
        vec = _vec_str(query_embedding)
        result = await db.execute(
            text("""
                SELECT
                    pc.id          AS chunk_id,
                    pc.chunk_text,
                    pc.metadata,
                    pc.project_id,
                    p.title        AS project_title,
                    p.slug         AS project_slug,
                    (0.7 * (1 - (pc.embedding <=> CAST(:vec AS vector(1536)))) +
                     0.3 * COALESCE(ts_rank(
                         to_tsvector('french', pc.chunk_text),
                         plainto_tsquery('french', :query_text)
                     ), 0.0)) AS score
                FROM project_chunks pc
                JOIN projects p ON p.id = pc.project_id
                WHERE p.status = 'live'
                  AND pc.embedding IS NOT NULL
                ORDER BY score DESC
                LIMIT :top_k
            """),
            {"vec": vec, "query_text": query_text, "top_k": top_k},
        )
        return [self._row_to_chunk(r) for r in result.mappings().all()]

    # ── 4. Déduplification ───────────────────────────────────────────────────
    # Garde le meilleur chunk par (project_id, section).
    # Évite d'envoyer 3 chunks du même projet au LLM.

    def deduplicate(self, chunks: list[RetrievedChunk]) -> list[RetrievedChunk]:
        seen: dict[tuple, bool] = {}
        result: list[RetrievedChunk] = []
        for chunk in sorted(chunks, key=lambda c: c.score, reverse=True):
            key = (chunk.project_id, chunk.metadata.get("section", ""))
            if key not in seen:
                seen[key] = True
                result.append(chunk)
        return result[: self.TOP_K]


retriever = RetrieverService()
