# ── Stage 1 : dépendances ──────────────────────────────────────────────────────
# npm ci installe TOUTES les deps (dev incluses) — next build requiert
# TypeScript, ESLint et les @types/* pour compiler sans erreur.
# Le runner n'utilisera pas ce node_modules : standalone l'intègre déjà.
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# ── Stage 2 : build ────────────────────────────────────────────────────────────
FROM node:20-alpine AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Variables d'env publiques nécessaires au build (inlinées par webpack).
# Ne pas mettre ici les secrets (AUTH_SECRET, OPENAI_API_KEY, etc.).
ARG NEXT_PUBLIC_API_URL=http://localhost:8000
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_TELEMETRY_DISABLED=1

RUN npm run build

# ── Stage 3 : runner ───────────────────────────────────────────────────────────
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Utilisateur non-root : atténue l'impact d'une faille d'exécution de code.
RUN addgroup --system --gid 1001 nodejs && \
    adduser  --system --uid 1001 nextjs

# public/ : assets statiques servis directement par Next.js
COPY --from=builder /app/public ./public

# standalone/ : serveur Node.js minimal (~80 MB vs ~500 MB avec node_modules)
# server.js + les node_modules strictement nécessaires au runtime sont inclus.
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./

# static/ doit être dans .next/static/ par rapport à la racine du standalone
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["node", "server.js"]
