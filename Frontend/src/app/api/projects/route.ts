/**
 * app/api/projects/route.ts — Proxy vers le backend FastAPI.
 *
 * Traductions appliquées ici (le frontend et le backend parlent des dialects différents) :
 *
 *  Paramètre tags :
 *    Frontend envoie :  ?tags=fastapi,nextjs   (virgule-séparé, param unique)
 *    Backend attend  :  ?tag=fastapi&tag=nextjs (paramètre répété au singulier)
 *    → on éclate la valeur comma-séparée en plusieurs params `tag=`.
 *
 *  Champ cover image :
 *    Backend renvoie :  cover_url: "https://..."  (string, snake_case)
 *    Frontend attend :  coverImage: { src, alt, width, height }  (objet, camelCase)
 *    → normalizeItems() construit l'objet à partir de cover_url.
 *
 * Cache :
 *   `cache: 'no-store'` sur le fetch backend ; SWR côté client gère la revalidation.
 */

import { NextRequest, NextResponse } from 'next/server';
import type { ProjectPreview } from '@/types/project';
import { env, backendUrl } from '@/lib/env'

// ─── Config ───────────────────────────────────────────────────────────────────

const BACKEND_URL = backendUrl;
const TIMEOUT_MS  = 5_000;

// ─── Types internes ───────────────────────────────────────────────────────────

/** Shape brute telle que renvoyée par le backend */
interface RawProject {
  slug:      string;
  title:     string;
  tagline?:  string | null;
  cover_url?: string | null;
  tags?:     string[];
  stack?:    unknown[];
  status?:   string;
  [key: string]:  unknown;
}

interface NormalizedResponse {
  items: ProjectPreview[];
  total: number;
}

// ─── Transformation des items ─────────────────────────────────────────────────

/**
 * Convertit un objet brut du backend vers le shape attendu par le frontend.
 *
 * cover_url (string | null) → coverImage ({ src, alt, width, height }) | undefined
 * Les autres champs sont passés tels quels (le backend et le frontend utilisent
 * les mêmes noms pour slug, title, tagline, tags, stack, status).
 */
function normalizeItem(raw: RawProject): ProjectPreview {
  const { cover_url, ...rest } = raw;

  const coverImage = cover_url
    ? {
        src:    cover_url,
        alt:    raw.title ?? '',
        width:  1920,
        height: 1080,
      }
    : undefined;

  return {
    ...rest,
    coverImage,
  } as unknown as ProjectPreview;
}

/**
 * Normalise n'importe quelle réponse backend vers { items, total }.
 *
 * Le backend FastAPI peut renvoyer :
 *  - un tableau brut          : RawProject[]
 *  - un objet paginé          : { items: RawProject[], total: number, ... }
 */
function normalizeResponse(raw: unknown): NormalizedResponse {
  let rawItems: RawProject[] = [];
  let total = 0;

  if (Array.isArray(raw)) {
    rawItems = raw as RawProject[];
    total    = rawItems.length;
  } else if (raw !== null && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;

    if (Array.isArray(obj.items)) {
      rawItems = obj.items as RawProject[];
      total    = typeof obj.total === 'number' ? obj.total : rawItems.length;
    } else if (Array.isArray(obj.data)) {
      rawItems = obj.data as RawProject[];
      total    = typeof obj.count === 'number' ? obj.count : rawItems.length;
    } else if (Array.isArray(obj.results)) {
      rawItems = obj.results as RawProject[];
      total    = typeof obj.count === 'number' ? obj.count : rawItems.length;
    }
  }

  return {
    items: rawItems.map(normalizeItem),
    total,
  };
}

// ─── Construction de l'URL backend ────────────────────────────────────────────

/**
 * Traduit les query params du frontend vers ceux attendus par le backend.
 *
 * Traductions :
 *   tags=fastapi,nextjs  →  tag=fastapi&tag=nextjs  (le backend veut ?tag= répété)
 *   Tous les autres params sont passés tels quels.
 */
function buildBackendUrl(incomingParams: URLSearchParams): string {
  const url = new URL(`${BACKEND_URL}/projects`);

  incomingParams.forEach((value, key) => {
    if (key === 'tags') {
      // Éclater la liste comma-séparée en plusieurs params `tag=`
      value.split(',').filter(Boolean).forEach((tag) => {
        url.searchParams.append('tag', tag.trim());
      });
    } else {
      url.searchParams.set(key, value);
    }
  });

  return url.toString();
}

// ─── Route Handler ────────────────────────────────────────────────────────────

export async function GET(request: NextRequest): Promise<NextResponse> {
  const backendUrl = buildBackendUrl(request.nextUrl.searchParams);

  const controller = new AbortController();
  const timerId    = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(backendUrl, {
      signal:  controller.signal,
      cache:   'no-store',
      headers: { Accept: 'application/json' },
    });

    if (!res.ok) {
      console.error(`[api/projects] Backend ${res.status} — ${backendUrl}`);
      return NextResponse.json(
        { items: [], total: 0, error: `Backend returned ${res.status}` },
        { status: res.status },
      );
    }

    const raw  = await res.json() as unknown;
    const body = normalizeResponse(raw);

    return NextResponse.json(body);

  } catch (err) {
    if (err instanceof Error) {
      if (err.name === 'AbortError') {
        console.error('[api/projects] Backend timeout');
        return NextResponse.json(
          { items: [], total: 0, error: 'Backend timeout' },
          { status: 504 },
        );
      }
      if ((err as NodeJS.ErrnoException).code === 'ECONNREFUSED') {
        return NextResponse.json(
          { items: [], total: 0, error: 'Backend unavailable' },
          { status: 503 },
        );
      }
    }

    console.error('[api/projects] Unexpected error:', err);
    return NextResponse.json(
      { items: [], total: 0, error: 'Internal error' },
      { status: 500 },
    );
  } finally {
    clearTimeout(timerId);
  }
}
