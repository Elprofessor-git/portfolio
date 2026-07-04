#!/usr/bin/env bash
# ══════════════════════════════════════════════════════════════════════
#  scripts/setup-env.sh
#  Initialise backend/.env et frontend/.env.local depuis les .env.example
#  Usage : bash scripts/setup-env.sh [--force]
# ══════════════════════════════════════════════════════════════════════
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
BACKEND_ENV="$ROOT_DIR/backend/.env"
FRONTEND_ENV="$ROOT_DIR/frontend/.env.local"

# ── Couleurs ─────────────────────────────────────────────────────────
BOLD='\033[1m'
CYAN='\033[0;36m'
GREEN='\033[0;32m'
YELLOW='\033[0;33m'
RED='\033[0;31m'
RESET='\033[0m'

# ── Helpers ───────────────────────────────────────────────────────────

header() { echo -e "\n${CYAN}${BOLD}$*${RESET}"; }
info()   { echo -e "  ${GREEN}✓${RESET} $*"; }
warn()   { echo -e "  ${YELLOW}⚠${RESET}  $*"; }
error()  { echo -e "  ${RED}✗${RESET} $*"; }

# Demande une valeur à l'utilisateur.
# Usage : ask "Label" "default_value" → écrit dans $REPLY
ask() {
  local label="$1"
  local default="${2:-}"
  if [[ -n "$default" ]]; then
    echo -en "  ${BOLD}${label}${RESET} [${default}] : "
  else
    echo -en "  ${BOLD}${label}${RESET} : "
  fi
  read -r REPLY
  if [[ -z "$REPLY" && -n "$default" ]]; then
    REPLY="$default"
  fi
}

# Demande un secret (masqué) — utilise read -s
ask_secret() {
  local label="$1"
  echo -en "  ${BOLD}${label}${RESET} (masqué) : "
  read -rs REPLY
  echo
}

# Génère un secret aléatoire avec openssl
gen_secret() {
  openssl rand -base64 32 2>/dev/null || \
    python3 -c "import secrets; print(secrets.token_urlsafe(32))"
}

gen_hex_secret() {
  openssl rand -hex 32 2>/dev/null || \
    python3 -c "import secrets; print(secrets.token_hex(32))"
}

# Vérifie si un fichier existe et demande confirmation avant d'écraser
check_overwrite() {
  local file="$1"
  if [[ -f "$file" ]]; then
    if [[ "${FORCE:-false}" == "true" ]]; then
      warn "Écrasement forcé de $(basename "$file")"
      return 0
    fi
    echo -en "\n  ${YELLOW}$(basename "$file") existe déjà. Écraser ?${RESET} [y/N] "
    read -r confirm
    [[ "$confirm" =~ ^[yY]$ ]] || return 1
  fi
  return 0
}

# ── Parse args ────────────────────────────────────────────────────────
FORCE=false
for arg in "$@"; do
  [[ "$arg" == "--force" ]] && FORCE=true
done

# ══════════════════════════════════════════════════════════════════════
echo -e "\n${BOLD}Portfolio — Initialisation des variables d'environnement${RESET}"
echo -e "Réponds aux questions ci-dessous. Appuie sur Entrée pour garder la valeur par défaut.\n"

# ══════════════════════════════════════════════════════════════════════
#  BACKEND
# ══════════════════════════════════════════════════════════════════════

if check_overwrite "$BACKEND_ENV"; then

  header "BACKEND (backend/.env)"

  # Base de données
  ask "DATABASE_URL" "postgresql+asyncpg://postgres:postgres@localhost:5432/portfolio"
  DB_URL="$REPLY"

  # Application
  ask "ENVIRONMENT" "development"
  BE_ENV="$REPLY"

  ask "SECRET_KEY (laisser vide pour générer)"
  if [[ -z "$REPLY" ]]; then
    REPLY="$(gen_hex_secret)"
    info "SECRET_KEY généré automatiquement"
  fi
  BE_SECRET_KEY="$REPLY"

  # OpenAI
  ask "OPENAI_API_KEY" "sk-test"
  OPENAI_KEY="$REPLY"

  ask "OPENAI_EMBEDDING_MODEL" "text-embedding-3-small"
  EMBED_MODEL="$REPLY"

  ask "OPENAI_CHAT_MODEL" "gpt-4o"
  CHAT_MODEL="$REPLY"

  # S3
  ask "AWS_ACCESS_KEY_ID (laisser vide pour ignorer)"
  AWS_KEY_ID="$REPLY"
  AWS_SECRET=""
  S3_BUCKET=""
  S3_URL=""
  if [[ -n "$AWS_KEY_ID" ]]; then
    ask_secret "AWS_SECRET_ACCESS_KEY"
    AWS_SECRET="$REPLY"
    ask "AWS_REGION" "eu-west-3"
    AWS_REGION_VAL="$REPLY"
    ask "S3_BUCKET_NAME" "portfolio-images"
    S3_BUCKET="$REPLY"
    ask "S3_PUBLIC_URL" "https://${S3_BUCKET}.s3.${AWS_REGION_VAL}.amazonaws.com"
    S3_URL="$REPLY"
  else
    AWS_REGION_VAL="eu-west-3"
    warn "AWS S3 non configuré (optionnel en dev)"
  fi

  # Sécurité
  ask "ADMIN_API_KEY" "secret-local"
  ADMIN_KEY="$REPLY"

  ask "RAG_API_KEY" "$ADMIN_KEY"
  RAG_KEY="$REPLY"

  ask "NEXTJS_REVALIDATE_URL" "http://localhost:3000"
  REVAL_URL="$REPLY"

  ask "NEXTJS_REVALIDATE_SECRET" "secret-local"
  REVAL_SECRET="$REPLY"

  # CORS
  ask "CORS_ORIGINS" '["http://localhost:3000"]'
  CORS="$REPLY"

  # Écriture
  cat > "$BACKEND_ENV" << ENVEOF
# Généré par scripts/setup-env.sh — $(date -u +"%Y-%m-%dT%H:%M:%SZ")
# NE PAS commiter ce fichier !

DATABASE_URL=${DB_URL}

ENVIRONMENT=${BE_ENV}
SECRET_KEY=${BE_SECRET_KEY}

OPENAI_API_KEY=${OPENAI_KEY}
OPENAI_EMBEDDING_MODEL=${EMBED_MODEL}
OPENAI_CHAT_MODEL=${CHAT_MODEL}

AWS_ACCESS_KEY_ID=${AWS_KEY_ID}
AWS_SECRET_ACCESS_KEY=${AWS_SECRET}
AWS_REGION=${AWS_REGION_VAL}
S3_BUCKET_NAME=${S3_BUCKET}
S3_PUBLIC_URL=${S3_URL}

ADMIN_API_KEY=${ADMIN_KEY}
RAG_API_KEY=${RAG_KEY}
NEXTJS_REVALIDATE_URL=${REVAL_URL}
NEXTJS_REVALIDATE_SECRET=${REVAL_SECRET}

CORS_ORIGINS=${CORS}
ENVEOF

  info "backend/.env créé"
fi

# ══════════════════════════════════════════════════════════════════════
#  FRONTEND
# ══════════════════════════════════════════════════════════════════════

if check_overwrite "$FRONTEND_ENV"; then

  header "FRONTEND (frontend/.env.local)"

  # API
  ask "NEXT_PUBLIC_API_URL" "http://localhost:8000"
  API_URL="$REPLY"

  ask "NEXT_PUBLIC_SITE_URL (laisser vide si dev local)" ""
  SITE_URL="$REPLY"

  # NextAuth
  ask "ADMIN_EMAIL" "admin@tondomaine.com"
  FE_ADMIN_EMAIL="$REPLY"

  warn "ADMIN_HASHED_PASSWORD : génère-le avec :"
  warn "  cd frontend && npx tsx scripts/hash-password.ts \"ton_mot_de_passe\""
  ask "ADMIN_HASHED_PASSWORD (coller le hash bcrypt)"
  FE_ADMIN_HASH="$REPLY"

  # AUTH_SECRET — toujours généré automatiquement
  FE_AUTH_SECRET="$(gen_secret)"
  info "AUTH_SECRET généré automatiquement (openssl rand -base64 32)"

  # RAG
  ask "RAG_API_KEY" "${ADMIN_KEY:-secret-local}"
  FE_RAG_KEY="$REPLY"

  ask "NEXTJS_REVALIDATE_SECRET" "${REVAL_SECRET:-secret-local}"
  FE_REVAL_SECRET="$REPLY"

  # Email
  ask "RESEND_API_KEY (laisser vide pour ignorer)"
  FE_RESEND="$REPLY"

  ask "TO_EMAIL (destinataire des messages contact)"
  FE_TO_EMAIL="$REPLY"

  # Upstash
  ask "UPSTASH_REDIS_REST_URL (laisser vide pour ignorer)"
  FE_UPSTASH_URL="$REPLY"
  FE_UPSTASH_TOKEN=""
  if [[ -n "$FE_UPSTASH_URL" ]]; then
    ask_secret "UPSTASH_REDIS_REST_TOKEN"
    FE_UPSTASH_TOKEN="$REPLY"
  else
    warn "Upstash non configuré — rate limiting désactivé"
  fi

  # Dev helpers
  ask "MOCK_CHAT" "false"
  FE_MOCK_CHAT="$REPLY"

  # Écriture
  {
    echo "# Généré par scripts/setup-env.sh — $(date -u +"%Y-%m-%dT%H:%M:%SZ")"
    echo "# NE PAS commiter ce fichier !"
    echo ""
    echo "NEXT_PUBLIC_API_URL=${API_URL}"
    [[ -n "$SITE_URL" ]] && echo "NEXT_PUBLIC_SITE_URL=${SITE_URL}"
    echo ""
    echo "ADMIN_EMAIL=${FE_ADMIN_EMAIL}"
    echo "ADMIN_HASHED_PASSWORD=${FE_ADMIN_HASH}"
    echo "AUTH_SECRET=${FE_AUTH_SECRET}"
    echo ""
    echo "RAG_API_KEY=${FE_RAG_KEY}"
    echo "NEXTJS_REVALIDATE_SECRET=${FE_REVAL_SECRET}"
    echo ""
    [[ -n "$FE_RESEND" ]]      && echo "RESEND_API_KEY=${FE_RESEND}"
    [[ -n "$FE_TO_EMAIL" ]]    && echo "TO_EMAIL=${FE_TO_EMAIL}"
    echo ""
    [[ -n "$FE_UPSTASH_URL" ]] && echo "UPSTASH_REDIS_REST_URL=${FE_UPSTASH_URL}"
    [[ -n "$FE_UPSTASH_TOKEN" ]] && echo "UPSTASH_REDIS_REST_TOKEN=${FE_UPSTASH_TOKEN}"
    echo ""
    echo "MOCK_CHAT=${FE_MOCK_CHAT}"
  } > "$FRONTEND_ENV"

  info "frontend/.env.local créé"
fi

# ── Résumé ────────────────────────────────────────────────────────────
echo ""
echo -e "${BOLD}Terminé.${RESET}"
[[ -f "$BACKEND_ENV"  ]] && info "backend/.env          → $(wc -l < "$BACKEND_ENV") lignes"
[[ -f "$FRONTEND_ENV" ]] && info "frontend/.env.local   → $(wc -l < "$FRONTEND_ENV") lignes"
echo ""
echo -e "  Prochaine étape backend  : ${CYAN}cd backend && make migrate && make seed${RESET}"
echo -e "  Prochaine étape frontend : ${CYAN}cd frontend && npm run dev${RESET}"
echo ""
