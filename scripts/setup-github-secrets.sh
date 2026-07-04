#!/bin/bash
set -e
REPO="tonhandle/portfolio"

echo "Configuration des secrets GitHub pour $REPO"

# Secrets Docker Hub
gh secret set DOCKERHUB_USERNAME --repo $REPO
gh secret set DOCKERHUB_TOKEN    --repo $REPO

# Secrets VPS
gh secret set VPS_HOST    --repo $REPO
gh secret set VPS_USER    --repo $REPO
gh secret set VPS_SSH_KEY --body "$(cat ~/.ssh/id_ed25519)" --repo $REPO

# URLs production
gh secret set PROD_URL     --repo $REPO  # https://tondomaine.com
gh secret set PROD_API_URL --repo $REPO  # https://api.tondomaine.com

# Secrets API
gh secret set PROD_ADMIN_API_KEY --repo $REPO
gh secret set PROD_OPENAI_KEY    --repo $REPO
gh secret set S3_BUCKET_NAME     --repo $REPO

echo "✓ Tous les secrets configurés"

# Usage : gh auth login && bash scripts/setup-github-secrets.sh
