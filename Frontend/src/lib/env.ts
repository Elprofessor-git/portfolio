import { z } from 'zod'

// Les variables optionnelles peuvent être absentes (undefined) ou vides ("").
// .optional() accepte undefined mais pas "". Ce preprocess convertit "" → undefined
// pour que les validateurs de format (url, email, startsWith) ne soient pas invoqués
// sur une chaîne vide issue d'un .env.docker avec RESEND_API_KEY= ou TO_EMAIL=.
const opt = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((v) => (v === '' ? undefined : v), schema.optional())

// ── Variables serveur (jamais exposées au client) ─────────────────────────────
const serverSchema = z.object({
  ADMIN_EMAIL:               z.string().email(),
  ADMIN_HASHED_PASSWORD:     z.string().min(60, 'Hash bcrypt invalide (min 60 chars)'),
  AUTH_SECRET:               z.string().min(32, 'AUTH_SECRET trop court (min 32 chars)'),
  ADMIN_API_KEY:             z.string().min(1),
  RAG_API_KEY:               z.string().min(1),
  NEXTJS_REVALIDATE_SECRET:  z.string().min(1),
  RESEND_API_KEY:            opt(z.string().startsWith('re_')),
  UPSTASH_REDIS_REST_URL:    opt(z.string().url()),
  UPSTASH_REDIS_REST_TOKEN:  opt(z.string().min(1)),
  TO_EMAIL:                  opt(z.string().email()),
  MOCK_CHAT:                 z.enum(['true', 'false']).default('false'),
  NODE_ENV:                  z.enum(['development', 'production', 'test']).default('development'),
})

// ── Variables publiques (préfixe NEXT_PUBLIC_) ────────────────────────────────
const clientSchema = z.object({
  NEXT_PUBLIC_API_URL: opt(z.string().url()),
})

// ── Validation au démarrage ───────────────────────────────────────────────────
function validateEnv() {
  const serverResult = serverSchema.safeParse(process.env)
  const clientResult = clientSchema.safeParse(process.env)
  const errors: string[] = []

  if (!serverResult.success) {
    serverResult.error.issues.forEach((issue) => {
      errors.push(`  ✗ ${issue.path.join('.')}: ${issue.message}`)
    })
  }
  if (!clientResult.success) {
    clientResult.error.issues.forEach((issue) => {
      errors.push(`  ✗ ${issue.path.join('.')}: ${issue.message}`)
    })
  }

  if (errors.length > 0) {
    console.error("\n❌ Variables d'environnement invalides :\n")
    console.error(errors.join('\n'))
    console.error("\nConsulte .env.example pour les valeurs requises.\n")
    throw new Error('Invalid environment variables')
  }

  return {
    server: serverResult.data!,
    client: clientResult.data!,
  }
}

// Exécuté uniquement côté serveur, hors phase de build Next.js.
// Durant `next build`, NEXT_PHASE='phase-production-build' — les modules sont
// importés pour collecter les métadonnées mais les secrets ne sont pas requis.
// La validation s'effectue à la première vraie requête serveur.
const isBrowser   = typeof window !== 'undefined';
const isBuildPhase = process.env.NEXT_PHASE === 'phase-production-build';

export const env =
  !isBrowser && !isBuildPhase
    ? validateEnv()
    : { server: {} as z.infer<typeof serverSchema>, client: clientSchema.parse(process.env) }

/**
 * URL interne du backend FastAPI.
 * En Docker : utilise le nom de service (http://fastapi:8000) pour les fetches SSR.
 * Hors Docker ou côté client : retombe sur NEXT_PUBLIC_API_URL.
 */
export const backendUrl: string =
  process.env.FASTAPI_INTERNAL_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  'http://localhost:8000'
