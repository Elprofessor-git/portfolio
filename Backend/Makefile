.PHONY: run migrate rollback rollback-all migration migration-manual \
        history current heads db-reset seed test reindex setup-supabase setup-s3 verify-schema

run:
	.venv/bin/uvicorn app.main:app --reload --port 8000 --no-server-header

# ── Alembic ────────────────────────────────────────────────────────────────────

migrate:
	.venv/bin/alembic upgrade head

rollback:
	.venv/bin/alembic downgrade -1

rollback-all:
	.venv/bin/alembic downgrade base

migration:
	@read -p "Message de migration: " msg; \
	.venv/bin/alembic revision --autogenerate -m "$$msg"

migration-manual:
	@read -p "Message de migration: " msg; \
	.venv/bin/alembic revision -m "$$msg"

history:
	.venv/bin/alembic history --verbose

current:
	.venv/bin/alembic current

heads:
	.venv/bin/alembic heads

db-reset:
	@echo "⚠️  Supprime et recrée toute la base — ES-TU SÛR ? (ctrl+c pour annuler)"
	@sleep 3
	.venv/bin/alembic downgrade base
	.venv/bin/alembic upgrade head
	.venv/bin/python scripts/seed.py

# ── Outils ─────────────────────────────────────────────────────────────────────

verify-schema:
	PYTHONPATH=. .venv/bin/python scripts/verify_schema.py

seed:
	.venv/bin/python scripts/seed.py

reindex:
	.venv/bin/python scripts/reindex.py

setup-supabase:
	.venv/bin/python scripts/setup-supabase.py

# AWS S3 — MASQUÉ, conservé pour un éventuel retour
setup-s3:
	.venv/bin/python scripts/setup-s3.py

test:
	.venv/bin/pytest tests/ -v

benchmark:
	PYTHONPATH=. .venv/bin/python scripts/benchmark_pgvector.py
