import { NextResponse } from 'next/server';
import { env, backendUrl } from '@/lib/env'

const BACKEND_URL = backendUrl;
const TIMEOUT_MS  = 5_000;

/**
 * GET /api/skills
 * Proxy léger vers GET {BACKEND_URL}/skills.
 * Retourne Skill[] tel quel — la transformation en SkillCategory[] est faite côté client.
 * Cache de 24h (les compétences changent rarement).
 */
export async function GET(): Promise<NextResponse> {
  const controller = new AbortController();
  const timerId    = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(`${BACKEND_URL}/skills`, {
      signal:  controller.signal,
      headers: { Accept: 'application/json' },
      next:    { revalidate: 86400 },
    });

    if (!res.ok) {
      console.error(`[api/skills] Backend ${res.status}`);
      return NextResponse.json([], { status: res.status });
    }

    const raw = (await res.json()) as unknown;
    // Backend renvoie soit Skill[] (array), soit { category: Skill[] } (dict groupé)
    const skills: unknown[] = Array.isArray(raw)
      ? raw
      : raw !== null && typeof raw === 'object'
        ? Object.values(raw as Record<string, unknown[]>).flat()
        : [];
    return NextResponse.json(skills);

  } catch (err) {
    if ((err as Error).name === 'AbortError') {
      return NextResponse.json([], { status: 504 });
    }
    return NextResponse.json([], { status: 503 });
  } finally {
    clearTimeout(timerId);
  }
}
