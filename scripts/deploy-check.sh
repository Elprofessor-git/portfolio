#!/usr/bin/env bash
# ══════════════════════════════════════════════════════════════════════
#  scripts/deploy-check.sh
#  Vérifie les prérequis avant déploiement (Railway, Render, VPS)
#  Usage : bash scripts/deploy-check.sh [--backend-env PATH] [--frontend-env PATH]
#
#  Par défaut lit :
#    Backend/.env  (ou Backend/.env.prod si présent)
#    Frontend/.env.local
# ══════════════════════════════════════════════════════════════════════
set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"

# ── Args ─────────────────────────────────────────────────────────────
BACKEND_ENV="${ROOT_DIR}/Backend/.env"
FRONTEND_ENV="${ROOT_DIR}/Frontend/.env.local"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --backend-env)  BACKEND_ENV="$2";  shift 2 ;;
    --frontend-env) FRONTEND_ENV="$2"; shift 2 ;;
    --help|-h)
      echo "Usage: $0 [--backend-env PATH] [--frontend-env PATH]"
      exit 0 ;;
    *) shift ;;
  esac
done

# ── Couleurs ─────────────────────────────────────────────────────────
BOLD='\033[1m'
GREEN='\033[0;32m'
YELLOW='\033[0;33m'
RED='\033[0;31m'
CYAN='\033[0;36m'
RESET='\033[0m'

PASS=0; WARN=0; FAIL=0

ok()     { echo -e "  ${GREEN}✓${RESET} $*";   PASS=$((PASS + 1)); }
warn()   { echo -e "  ${YELLOW}⚠${RESET}  $*"; WARN=$((WARN + 1)); }
fail()   { echo -e "  ${RED}✗${RESET} $*";     FAIL=$((FAIL + 1)); }
header() { echo -e "\n${CYAN}${BOLD}$*${RESET}"; }
skip()   { echo -e "  ${BOLD}–${RESET} $* ${YELLOW}(ignoré)${RESET}"; }

# ── Chargement .env ──────────────────────────────────────────────────
# Parse le fichier ligne par ligne SANS passer par source/eval.
# Évite l'expansion shell des valeurs (bcrypt $2b$12$..., JSON [...]).
load_env() {
  local file="$1"
  if [[ ! -f "$file" ]]; then
    warn "Fichier env non trouvé : $file — les variables seront lues depuis l'environnement courant"
    return 0
  fi
  while IFS= read -r line || [[ -n "$line" ]]; do
    # Skip commentaires et lignes vides
    [[ "$line" =~ ^[[:space:]]*# ]] && continue
    [[ -z "${line//[[:space:]]/}" ]] && continue
    # Extrait KEY=VALUE
    [[ "$line" =~ ^[[:space:]]*([A-Za-z_][A-Za-z0-9_]*)=(.*) ]] || continue
    local key="${BASH_REMATCH[1]}"
    local val="${BASH_REMATCH[2]}"
    # Supprime les commentaires inline (espace + # en fin de valeur)
    val="${val%%' #'*}"
    # Supprime les guillemets englobants simples ou doubles
    if   [[ "$val" =~ ^\"(.*)\"$ ]]; then val="${BASH_REMATCH[1]}"
    elif [[ "$val" =~ ^\'(.*)\'$ ]]; then val="${BASH_REMATCH[1]}"
    fi
    # Export sans re-expansion : "$key=$val" étend $val une seule fois
    export "$key=$val"
  done < "$file"
}

# ── Vérification de variable ─────────────────────────────────────────
# check_var NAME [FORBIDDEN_VALUE]
# fail si vide ou égale à la valeur interdite (ex: valeur par défaut dev)
check_var() {
  local name="$1"
  local forbidden="${2:-__NONE__}"
  local value="${!name:-}"

  if [[ -z "$value" ]]; then
    fail "${name} : non défini"
  elif [[ "$value" == "$forbidden" ]]; then
    fail "${name} : valeur par défaut non sécurisée (\"${forbidden}\")"
  else
    ok "${name}"
  fi
}

# ── Vérification optionnelle ─────────────────────────────────────────
check_optional() {
  local name="$1"
  local value="${!name:-}"
  if [[ -z "$value" ]]; then
    skip "${name} : non défini (optionnel)"
  else
    ok "${name}"
  fi
}

# ══════════════════════════════════════════════════════════════════════
echo -e "\n${BOLD}Portfolio — Pre-deploy check${RESET}"
echo -e "Cible : ${CYAN}production${RESET}\n"
echo -e "  Backend env  : ${BACKEND_ENV}"
echo -e "  Frontend env : ${FRONTEND_ENV}"

load_env "$BACKEND_ENV"
load_env "$FRONTEND_ENV"

# ══════════════════════════════════════════════════════════════════════
header "1/5  Variables backend"

check_var "DATABASE_URL"
if [[ -n "${DATABASE_URL:-}" && "${DATABASE_URL:-}" != *"asyncpg"* ]]; then
  fail "DATABASE_URL : doit utiliser postgresql+asyncpg://"
fi

check_var "OPENAI_API_KEY"
if [[ "${OPENAI_API_KEY:-}" == "sk-test" ]]; then
  warn "OPENAI_API_KEY=sk-test — RAG désactivé en production"
fi

check_var "ADMIN_API_KEY"    "secret-local"
check_var "RAG_API_KEY"      "secret-local"
check_var "SECRET_KEY"       "change-me-in-production"
check_var "NEXTJS_REVALIDATE_SECRET" "secret-local"
check_var "NEXTJS_REVALIDATE_URL"

ENVIRONMENT="${ENVIRONMENT:-development}"
if [[ "$ENVIRONMENT" != "production" ]]; then
  warn "ENVIRONMENT=${ENVIRONMENT} — pense à setter ENVIRONMENT=production sur la plateforme"
fi

# CORS
if [[ -z "${CORS_ORIGINS:-}" ]]; then
  fail "CORS_ORIGINS : non défini"
elif [[ "${CORS_ORIGINS:-}" == *"localhost"* ]]; then
  fail "CORS_ORIGINS contient localhost — interdit en production"
else
  ok "CORS_ORIGINS"
fi

# AWS S3 (requis en production)
check_var "AWS_ACCESS_KEY_ID"
check_var "AWS_SECRET_ACCESS_KEY"
check_var "S3_BUCKET_NAME"
check_var "S3_PUBLIC_URL"

# ══════════════════════════════════════════════════════════════════════
header "2/5  Variables frontend"

check_var "NEXT_PUBLIC_API_URL"
if [[ "${NEXT_PUBLIC_API_URL:-}" == *"localhost"* ]]; then
  fail "NEXT_PUBLIC_API_URL pointe vers localhost — doit être l'URL publique du backend"
fi

check_var "ADMIN_EMAIL"
check_var "ADMIN_HASHED_PASSWORD"

if [[ -z "${AUTH_SECRET:-}" ]]; then
  fail "AUTH_SECRET : non défini"
elif [[ ${#AUTH_SECRET} -lt 32 ]]; then
  fail "AUTH_SECRET : trop court (${#AUTH_SECRET} chars, min 32) — 'openssl rand -base64 32'"
else
  ok "AUTH_SECRET (${#AUTH_SECRET} chars)"
fi

check_var "NEXTJS_REVALIDATE_SECRET" "secret-local"

# Optionnels mais recommandés en production
check_optional "RESEND_API_KEY"
check_optional "TO_EMAIL"
check_optional "UPSTASH_REDIS_REST_URL"
check_optional "UPSTASH_REDIS_REST_TOKEN"

if [[ -n "${RESEND_API_KEY:-}" && "${RESEND_API_KEY:-}" != re_* ]]; then
  fail "RESEND_API_KEY : doit commencer par 're_'"
fi
if [[ -n "${UPSTASH_REDIS_REST_URL:-}" && -z "${UPSTASH_REDIS_REST_TOKEN:-}" ]]; then
  fail "UPSTASH_REDIS_REST_TOKEN : requis si UPSTASH_REDIS_REST_URL est défini"
fi

# ══════════════════════════════════════════════════════════════════════
header "3/5  Connexion base de données"

if [[ -z "${DATABASE_URL:-}" ]]; then
  skip "DATABASE_URL non défini — test ignoré"
else
  PSQL_URL="${DATABASE_URL/postgresql+asyncpg/postgresql}"
  SYNC_URL="${DATABASE_URL/postgresql+asyncpg/postgresql+psycopg2}"
  DB_OK=false

  if command -v psql &>/dev/null; then
    if psql "${PSQL_URL}" -c "SELECT 1" --quiet --tuples-only &>/dev/null 2>&1; then
      ok "PostgreSQL : connexion réussie"
      DB_OK=true
    else
      fail "PostgreSQL : connexion échouée (${DATABASE_URL%%@*}@...)"
    fi
  elif command -v python3 &>/dev/null; then
    if python3 - <<EOF 2>/dev/null
import sys
try:
    import psycopg2
    psycopg2.connect("${SYNC_URL}").close()
except Exception:
    sys.exit(1)
EOF
    then
      ok "PostgreSQL : connexion réussie (via psycopg2)"
      DB_OK=true
    else
      fail "PostgreSQL : connexion échouée (psycopg2)"
    fi
  else
    skip "PostgreSQL : psql et psycopg2 non disponibles"
  fi

  if [[ "$DB_OK" == true ]]; then
    # Vérifie les migrations Alembic
    if command -v psql &>/dev/null; then
      if psql "${PSQL_URL}" -c "\dt projects" --quiet --tuples-only 2>/dev/null | grep -q "projects"; then
        ok "Migrations : table 'projects' présente"
      else
        fail "Migrations : table 'projects' absente — lance 'make migrate'"
      fi

      CHUNK_COUNT=$(psql "${PSQL_URL}" -tAc "SELECT COUNT(*) FROM project_chunks" 2>/dev/null || echo "0")
      if [[ "${CHUNK_COUNT}" -gt 0 ]]; then
        ok "pgvector : ${CHUNK_COUNT} chunks indexés"
      else
        warn "pgvector : aucun chunk — lance 'make reindex' après déploiement"
      fi
    fi
  fi
fi

# ══════════════════════════════════════════════════════════════════════
header "4/5  OpenAI API"

if [[ -z "${OPENAI_API_KEY:-}" ]]; then
  fail "OPENAI_API_KEY : non défini"
elif [[ "${OPENAI_API_KEY:-}" == "sk-test" ]]; then
  warn "OPENAI_API_KEY=sk-test — test ignoré (mode mock)"
elif ! command -v curl &>/dev/null; then
  skip "curl non disponible — test OpenAI ignoré"
else
  HTTP_STATUS=$(curl -s -o /dev/null -w "%{http_code}" \
    -H "Authorization: Bearer ${OPENAI_API_KEY}" \
    "https://api.openai.com/v1/models" \
    --max-time 10 2>/dev/null || echo "000")

  case "$HTTP_STATUS" in
    200) ok "OpenAI API : clé valide (HTTP 200)" ;;
    401) fail "OpenAI API : clé invalide ou expirée (HTTP 401)" ;;
    429) warn "OpenAI API : rate limit (HTTP 429) — clé probablement valide" ;;
    000) warn "OpenAI API : timeout ou pas de réseau — test non concluant" ;;
    *)   fail "OpenAI API : réponse inattendue (HTTP ${HTTP_STATUS})" ;;
  esac
fi

# ══════════════════════════════════════════════════════════════════════
header "5/5  AWS S3"

if [[ -z "${S3_BUCKET_NAME:-}" ]]; then
  skip "S3_BUCKET_NAME non défini"
elif ! command -v aws &>/dev/null; then
  skip "AWS CLI non installé — 'pip install awscli' ou 'brew install awscli'"
else
  S3_ENV=(
    AWS_ACCESS_KEY_ID="${AWS_ACCESS_KEY_ID:-}"
    AWS_SECRET_ACCESS_KEY="${AWS_SECRET_ACCESS_KEY:-}"
    AWS_DEFAULT_REGION="${AWS_REGION:-eu-west-3}"
  )

  if env "${S3_ENV[@]}" aws s3 ls "s3://${S3_BUCKET_NAME}" --max-items 1 &>/dev/null 2>&1; then
    ok "S3 bucket '${S3_BUCKET_NAME}' : accessible"

    # Vérifie la config CORS
    if env "${S3_ENV[@]}" aws s3api get-bucket-cors --bucket "${S3_BUCKET_NAME}" &>/dev/null 2>&1; then
      ok "S3 CORS : configuré"
    else
      warn "S3 CORS : non configuré — lance 'cd Backend && make setup-s3'"
    fi

    # Vérifie la politique de bucket (accès public aux images)
    if env "${S3_ENV[@]}" aws s3api get-bucket-policy --bucket "${S3_BUCKET_NAME}" &>/dev/null 2>&1; then
      ok "S3 bucket policy : présente"
    else
      warn "S3 bucket policy : absente — images peut-être non publiques"
    fi
  else
    fail "S3 bucket '${S3_BUCKET_NAME}' : inaccessible (inexistant ou permissions insuffisantes)"
  fi
fi

# ══════════════════════════════════════════════════════════════════════
#  Résumé go / no-go
# ══════════════════════════════════════════════════════════════════════
echo -e "\n${BOLD}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${RESET}"
printf "  ${GREEN}✓${RESET} Succès        : %d\n"       "$PASS"
printf "  ${YELLOW}⚠${RESET}  Avertissements : %d\n"   "$WARN"
printf "  ${RED}✗${RESET} Erreurs       : %d\n"         "$FAIL"
echo -e "${BOLD}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${RESET}\n"

if [[ $FAIL -eq 0 && $WARN -eq 0 ]]; then
  echo -e "  ${GREEN}${BOLD}GO ✓  Prêt pour le déploiement.${RESET}"
  exit 0
elif [[ $FAIL -eq 0 ]]; then
  echo -e "  ${YELLOW}${BOLD}GO ⚠  Prêt — mais vérifie les avertissements ci-dessus.${RESET}"
  exit 0
else
  echo -e "  ${RED}${BOLD}NO-GO ✗  Corrige les ${FAIL} erreur(s) avant de déployer.${RESET}"
  exit 1
fi
