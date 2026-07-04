"""
Benchmark HNSW index performance across ef_search values.
Run from backend/: python scripts/benchmark_pgvector.py
Or: make benchmark
"""
import asyncio
import os
import statistics
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from sqlalchemy import text

from app.database import engine
from app.services.embedder import embedder

N_RUNS = 10
TOP_K = 5

CONFIGS = [
    {"ef_search": 10,  "label": "rapide (moins précis)"},
    {"ef_search": 40,  "label": "défaut"},
    {"ef_search": 100, "label": "précis (plus lent)"},
    {"ef_search": 200, "label": "très précis"},
]

TEST_QUERIES = [
    "projets FastAPI avec authentification",
    "machine learning et données",
    "interface React TypeScript",
]


def _vec_str(vec: list[float]) -> str:
    return "[" + ",".join(str(x) for x in vec) + "]"


async def count_chunks(conn) -> tuple[int, int]:
    row = await conn.execute(text(
        "SELECT COUNT(*) AS total, COUNT(DISTINCT project_id) AS projects "
        "FROM project_chunks pc "
        "JOIN projects p ON p.id = pc.project_id WHERE p.status = 'live'"
    ))
    r = row.fetchone()
    return r[0], r[1]


async def run_config(conn, cfg: dict, query_vecs: list[list[float]]) -> dict:
    await conn.execute(text(f"SET hnsw.ef_search = {cfg['ef_search']}"))

    latencies: list[float] = []
    result_count = 0

    for vec in query_vecs:
        vec_str = _vec_str(vec)
        for _ in range(N_RUNS):
            t0 = time.perf_counter()
            rows = await conn.execute(
                text("""
                    SELECT pc.chunk_text, p.title,
                           1 - (pc.embedding <=> CAST(:vec AS vector(1536))) AS score
                    FROM project_chunks pc
                    JOIN projects p ON p.id = pc.project_id
                    WHERE p.status = 'live'
                    ORDER BY pc.embedding <=> CAST(:vec AS vector(1536))
                    LIMIT :top_k
                """),
                {"vec": vec_str, "top_k": TOP_K},
            )
            elapsed = (time.perf_counter() - t0) * 1000
            latencies.append(elapsed)
            fetched = rows.fetchall()
            result_count = len(fetched)

    sorted_lat = sorted(latencies)
    p95_idx = max(0, int(len(sorted_lat) * 0.95) - 1)
    return {
        "avg": statistics.mean(latencies),
        "p50": statistics.median(latencies),
        "p95": sorted_lat[p95_idx],
        "min": sorted_lat[0],
        "max": sorted_lat[-1],
        "results": result_count,
        "n": len(latencies),
    }


async def benchmark() -> None:
    print("\nGénération des embeddings de test...")
    query_vecs = []
    for q in TEST_QUERIES:
        vec = await embedder.embed_query(q)
        query_vecs.append(vec)
        print(f"  ✓ \"{q}\"")

    async with engine.begin() as conn:
        total_chunks, total_projects = await count_chunks(conn)

    if total_chunks == 0:
        print("\n⚠️  Aucun chunk indexé (status='live'). Lance `make seed && make reindex` d'abord.")
        return

    print(f"\nDataset : {total_chunks} chunks — {total_projects} projet(s) live")
    print(f"Mesures : {len(TEST_QUERIES)} requêtes × {N_RUNS} runs = {len(TEST_QUERIES) * N_RUNS} latences par config\n")

    col_label = 28
    col_num   = 10

    header = (
        f"{'Config':<{col_label}}"
        f"{'Moy':>{col_num}}"
        f"{'P50':>{col_num}}"
        f"{'P95':>{col_num}}"
        f"{'Min':>{col_num}}"
        f"{'Max':>{col_num}}"
        f"{'Résultats':>{col_num}}"
    )
    print(header)
    print("-" * (col_label + col_num * 6))

    results: list[tuple[dict, dict]] = []

    async with engine.begin() as conn:
        for cfg in CONFIGS:
            stats = await run_config(conn, cfg, query_vecs)
            label = f"ef={cfg['ef_search']} ({cfg['label']})"
            print(
                f"{label:<{col_label}}"
                f"{stats['avg']:>{col_num - 2}.1f}ms"
                f"{stats['p50']:>{col_num - 2}.1f}ms"
                f"{stats['p95']:>{col_num - 2}.1f}ms"
                f"{stats['min']:>{col_num - 2}.1f}ms"
                f"{stats['max']:>{col_num - 2}.1f}ms"
                f"{stats['results']:>{col_num}}"
            )
            results.append((cfg, stats))

    _print_recommendation(total_chunks, results)


def _print_recommendation(total_chunks: int, results: list[tuple[dict, dict]]) -> None:
    print()
    print("Recommandation pour ce dataset :")

    # Find the config whose avg fits under 20ms, or pick the best trade-off
    best_cfg, best_stats = results[1]  # default = ef=40
    for cfg, stats in results:
        if stats["avg"] < 20.0:
            best_cfg, best_stats = cfg, stats

    print(f"  Dataset actuel ({total_chunks} chunks) → ef_search={best_cfg['ef_search']} "
          f"({best_stats['avg']:.1f}ms moy)")

    if total_chunks < 500:
        print("  < 500 chunks : ef=40 est suffisant, le gain de précision d'ef=100 est marginal.")
    elif total_chunks < 2000:
        print("  500–2000 chunks : ef=100 améliore la qualité RAG sans dépasser 50ms.")
    else:
        print("  > 2000 chunks : ef=200 si la qualité prime, ef=40 si la latence prime.")

    print()
    print("  Pour changer ef_search en prod, ajoute dans app/services/retriever.py :")
    print("    await db.execute(text(\"SET hnsw.ef_search = 100\"))")
    print("  avant la requête de similarité.")


if __name__ == "__main__":
    asyncio.run(benchmark())
