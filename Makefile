.PHONY: dev dev-bg stop logs logs-api logs-next shell-api shell-db \
        migrate rollback seed reindex setup-s3 verify-schema \
        test test-security benchmark \
        prod-build prod-up prod-down prod-logs prod-migrate \
        ssl-init ssl-renew \
        clean reset-db

# ── Développement ───────────────────────────────────────
dev:
	docker compose up --build

dev-bg:
	docker compose up --build -d

stop:
	docker compose down

logs:
	docker compose logs -f

logs-api:
	docker compose logs -f fastapi

logs-next:
	docker compose logs -f frontend

shell-api:
	docker compose exec fastapi bash

shell-db:
	docker compose exec postgres psql -U postgres -d portfolio

# ── Base de données ─────────────────────────────────────
migrate:
	docker compose exec fastapi alembic upgrade head

rollback:
	docker compose exec fastapi alembic downgrade -1

seed:
	docker compose exec fastapi python scripts/seed.py

reindex:
	docker compose exec fastapi python scripts/reindex.py

setup-s3:
	docker compose exec fastapi python scripts/setup-s3.py

verify-schema:
	docker compose exec fastapi python scripts/verify_schema.py

# ── Tests ───────────────────────────────────────────────
test:
	docker compose exec fastapi pytest tests/ -v

test-security:
	docker compose exec fastapi pytest tests/test_security.py -v

benchmark:
	docker compose exec fastapi python scripts/benchmark_pgvector.py

# ── Production ──────────────────────────────────────────
prod-build:
	docker compose -f docker-compose.prod.yml build

prod-up:
	docker compose -f docker-compose.prod.yml up -d

prod-down:
	docker compose -f docker-compose.prod.yml down

prod-logs:
	docker compose -f docker-compose.prod.yml logs -f

prod-migrate:
	docker compose -f docker-compose.prod.yml exec fastapi \
	  alembic upgrade head

ssl-init:
	docker compose -f docker-compose.prod.yml run certbot \
	  certonly --webroot -w /var/www/certbot \
	  -d tondomaine.com -d www.tondomaine.com \
	  --email ton@email.com --agree-tos --no-eff-email

ssl-renew:
	docker compose -f docker-compose.prod.yml run certbot renew

# ── Nettoyage ───────────────────────────────────────────
clean:
	docker compose down -v --remove-orphans
	docker system prune -f

reset-db:
	docker compose down -v
	docker compose up -d postgres
	sleep 3
	make migrate
	make seed
