"""
Re-index all projects — chunks + embeddings stored in project_chunks.
Run from backend/: python scripts/reindex.py
Or: make reindex
"""
import asyncio
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from app.database import AsyncSessionLocal
from app.services.indexer import indexer


async def main() -> None:
    async with AsyncSessionLocal() as db:
        result = await indexer.index_all_projects(db)

    print(f"✓ {result['success']}/{result['total']} projets indexés")
    if result["errors"]:
        print("Erreurs :")
        for err in result["errors"]:
            print(f"  - {err}")
        sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())
