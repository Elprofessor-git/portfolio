# ── Stage 1 : builder ──────────────────────────────────────────────────────────
FROM python:3.11-slim AS builder
WORKDIR /app

# gcc : compile les extensions C (asyncpg, uvloop, cryptography…)
# libpq-dev : headers PostgreSQL pour asyncpg sur certaines architectures
# Note : psycopg2-binary embarque sa propre libpq → libpq-dev non requis pour lui
RUN apt-get update && apt-get install -y --no-install-recommends \
        gcc \
        libpq-dev \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .

# Deps prod (filtrées) → /install-prod  : copiées dans le runner (image légère)
# Deps complètes       → /install       : utilisées en dev (target:builder)
# Les deux paths sont accessibles via PYTHONPATH/PATH ci-dessous.
RUN grep -vE '^\s*(pytest|aiosqlite|pytest-asyncio|pytest-mock)\b' requirements.txt \
        > requirements.prod.txt \
    && pip install --upgrade pip --quiet \
    && pip install --no-cache-dir --prefix=/install-prod -r requirements.prod.txt \
    && pip install --no-cache-dir --prefix=/install     -r requirements.txt

# En dev (target:builder), /install (deps complètes) est prioritaire.
# Le runner copie /install-prod vers /usr/local (sans pytest ni aiosqlite).
ENV PYTHONPATH=/install/lib/python3.11/site-packages
ENV PATH="/install/bin:${PATH}"

# ── Stage 2 : runner ───────────────────────────────────────────────────────────
FROM python:3.11-slim AS runner
WORKDIR /app

# libpq5 : bibliothèque runtime PostgreSQL (asyncpg + fallback psycopg2)
RUN apt-get update && apt-get install -y --no-install-recommends \
        libpq5 \
    && rm -rf /var/lib/apt/lists/*

# Packages Python prod depuis le builder (sans gcc, libpq-dev, ni pytest)
COPY --from=builder /install-prod /usr/local

# Utilisateur non-root : limite l'impact d'une exécution de code arbitraire
RUN useradd --system --uid 1001 --no-create-home --shell /sbin/nologin fastapi

COPY --chown=fastapi:fastapi . .

USER fastapi
EXPOSE 8000

# --workers 2        : deux processus async pour absorber les pics + redémarrage zéro-downtime
# --proxy-headers    : lit X-Forwarded-For / X-Forwarded-Proto depuis Nginx
# --forwarded-allow-ips * : fait confiance au proxy upstream (restreindre en prod si possible)
# --no-server-header : n'expose pas "uvicorn" dans les réponses HTTP
CMD ["uvicorn", "app.main:app", \
     "--host", "0.0.0.0", \
     "--port", "8000", \
     "--workers", "2", \
     "--proxy-headers", \
     "--forwarded-allow-ips", "*", \
     "--no-server-header"]
