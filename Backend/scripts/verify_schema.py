"""Vérifie que toutes les tables, index, vues et extensions existent en DB."""
import asyncio
import sys

from sqlalchemy import text

from app.database import engine

EXPECTED_TABLES = [
    "projects",
    "project_chunks",
    "project_images",
    "skills",
    "chat_logs",
    "contact_messages",
    "download_stats",
]

EXPECTED_INDEXES = [
    "idx_chunks_embedding_hnsw",
    "idx_projects_fts",
    "idx_chunks_project_id",
    "idx_chunks_metadata",
    "idx_images_project_sort",
    "idx_chat_session",
    "idx_chat_chunks",
    "idx_projects_tags",
    "idx_projects_updated",
]

EXPECTED_VIEWS = ["v_projects_list", "v_admin_stats"]

EXPECTED_EXTENSIONS = ["vector", "uuid-ossp", "pg_trgm"]


async def verify() -> bool:
    failures = 0

    async with engine.begin() as conn:
        # ── Tables ──────────────────────────────────────────────────────────
        print("\nTables :")
        rows = await conn.execute(
            text("SELECT tablename FROM pg_tables WHERE schemaname='public'")
        )
        existing_tables = {r[0] for r in rows}
        for t in EXPECTED_TABLES:
            ok = t in existing_tables
            print(f"  {'✓' if ok else '✗ MANQUANT'} {t}")
            if not ok:
                failures += 1

        # ── Index ───────────────────────────────────────────────────────────
        print("\nIndex :")
        rows = await conn.execute(
            text("SELECT indexname FROM pg_indexes WHERE schemaname='public'")
        )
        existing_indexes = {r[0] for r in rows}
        for i in EXPECTED_INDEXES:
            ok = i in existing_indexes
            print(f"  {'✓' if ok else '✗ MANQUANT'} {i}")
            if not ok:
                failures += 1

        # ── Vues ────────────────────────────────────────────────────────────
        print("\nVues :")
        rows = await conn.execute(
            text("SELECT viewname FROM pg_views WHERE schemaname='public'")
        )
        existing_views = {r[0] for r in rows}
        for v in EXPECTED_VIEWS:
            ok = v in existing_views
            print(f"  {'✓' if ok else '✗ MANQUANT'} {v}")
            if not ok:
                failures += 1

        # ── Extensions ──────────────────────────────────────────────────────
        print("\nExtensions :")
        rows = await conn.execute(
            text("SELECT extname FROM pg_extension")
        )
        existing_ext = {r[0] for r in rows}
        for e in EXPECTED_EXTENSIONS:
            ok = e in existing_ext
            print(f"  {'✓' if ok else '✗ MANQUANT'} {e}")
            if not ok:
                failures += 1

    return failures == 0


if __name__ == "__main__":
    ok = asyncio.run(verify())
    if ok:
        print("\n✓ Schéma complet.\n")
    else:
        print("\n✗ Schéma incomplet — relance 'make migrate'.\n")
        sys.exit(1)
