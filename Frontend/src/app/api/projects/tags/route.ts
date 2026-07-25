import { NextResponse } from 'next/server';
import { env, backendUrl } from '@/lib/env'

const BACKEND_URL = backendUrl;
const TIMEOUT_MS  = 5_000;

// ─── Normalisation ────────────────────────────────────────────────────────────

/**
 * Le backend peut renvoyer `string[]` ou `{ tags: string[] }` ou `{ items: string[] }`.
 * Cette fonction extrait toujours un tableau de strings.
 */
function normalizeTags(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.filter((t): t is string => typeof t === 'string');
  }
  if (raw !== null && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    for (const key of ['tags', 'items', 'data'] as const) {
      if (Array.isArray(obj[key])) {
        return (obj[key] as unknown[]).filter((t): t is string => typeof t === 'string');
      }
    }
  }
  return [];
}

// ─── Route handler ────────────────────────────────────────────────────────────

/**
 * GET /api/projects/tags
 * Proxy vers GET {BACKEND_URL}/projects/tags.
 * Retourne `string[]` trié alphabétiquement.
 * Cache de 5 min (les tags changent peu souvent).
 */
export async function GET(): Promise<NextResponse> {
  const controller = new AbortController();
  const timerId    = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(`${BACKEND_URL}/projects/tags`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
      next: { revalidate: 300 }, // 5 min
    });

    if (!res.ok) {
      return NextResponse.json([], { status: res.status });
    }

    const raw  = (await res.json()) as unknown;
    const tags = normalizeTags(raw).sort((a, b) => a.localeCompare(b));
    return NextResponse.json(tags);

  } catch (err) {
    if ((err as Error).name === 'AbortError') {
      return NextResponse.json([], { status: 504 }); // timeout
    }
    // ECONNREFUSED ou autre — backend down
    return NextResponse.json([], { status: 503 });

  } finally {
    clearTimeout(timerId);
  }
}
