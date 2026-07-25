import { Project, ProjectPreview } from '@/types/project';
import type { Skill } from '@/types/skill';

// ─── Types paginés ────────────────────────────────────────────────────────────

/**
 * Réponse paginée retournée par le backend et par les API routes internes.
 * Même shape que ProjectsApiResponse dans useProjects.
 */
export interface PaginatedResult<T> {
  items: T[];
  /** Nombre total d'éléments côté serveur (avant pagination) */
  total: number;
}

const API_BASE =
  process.env.FASTAPI_INTERNAL_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  'http://localhost:8000';

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Options fetch étendues avec le cache Next.js (tags, revalidate) */
type FetchOptions = RequestInit & {
  next?: {
    tags?: string[];
    revalidate?: number | false;
  };
};

/** Timeout par défaut : 5 s — évite de bloquer le rendu SSR si le backend est lent */
const FETCH_TIMEOUT_MS = 5_000;

async function apiFetch<T>(path: string, init?: FetchOptions): Promise<T> {
  const controller = new AbortController();
  const timerId    = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...init,
      // Le signal écrase celui de `init` s'il y en avait un — acceptable ici
      signal: controller.signal,
    });

    if (!res.ok) throw new Error(`API ${res.status} — ${path}`);
    return res.json() as Promise<T>;
  } finally {
    clearTimeout(timerId);
  }
}

// ─── Normalisation des réponses ───────────────────────────────────────────────

/**
 * Le backend FastAPI peut renvoyer un tableau brut `T[]` ou un objet paginé
 * `{ items: T[], total?: number, ... }`.
 * Cette fonction extrait toujours le tableau.
 */
function extractItems<T>(raw: unknown): T[] {
  if (Array.isArray(raw)) return raw as T[];

  if (raw !== null && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    // { items: T[] }  ou  { data: T[] }  ou  { results: T[] }
    for (const key of ['items', 'data', 'results'] as const) {
      if (Array.isArray(obj[key])) return obj[key] as T[];
    }
  }

  return [];
}

/**
 * Normalise une réponse brute en PaginatedResult.
 * Préserve le `total` renvoyé par le backend si disponible.
 */
function normalizePaginated<T>(raw: unknown): PaginatedResult<T> {
  const items = extractItems<T>(raw);

  if (raw !== null && typeof raw === 'object' && !Array.isArray(raw)) {
    const obj = raw as Record<string, unknown>;
    if (typeof obj.total === 'number') {
      return { items, total: obj.total };
    }
  }

  return { items, total: items.length };
}

// ─── Normalisation des items ProjectPreview ───────────────────────────────────

/** Shape brute d'un projet telle que renvoyée par le backend FastAPI */
interface RawProject {
  slug:       string;
  title:      string;
  tagline?:   string | null;
  cover_url?: string | null;
  [key: string]: unknown;
}

/**
 * Traduit un objet brut du backend vers le type `ProjectPreview` attendu par le frontend.
 *
 * Mapping principal :
 *   cover_url (string | null)  →  coverImage ({ src, alt, width, height })
 *
 * Tous les autres champs (slug, title, tagline, tags, stack, status, …)
 * sont passés tels quels — le backend et le frontend utilisent les mêmes noms.
 */
function normalizeProjectItem(raw: RawProject): ProjectPreview {
  const { cover_url, ...rest } = raw;

  const coverImage = cover_url
    ? { src: cover_url, alt: raw.title ?? '', width: 1920, height: 1080 }
    : undefined;

  return { ...rest, coverImage } as unknown as ProjectPreview;
}

/** Extrait et normalise les items ProjectPreview depuis une réponse brute */
function extractProjects(raw: unknown): ProjectPreview[] {
  return extractItems<RawProject>(raw).map(normalizeProjectItem);
}

/** Extrait, normalise et renvoie un PaginatedResult<ProjectPreview> */
function normalizePaginatedProjects(raw: unknown): PaginatedResult<ProjectPreview> {
  const paginated = normalizePaginated<RawProject>(raw);
  return {
    items: paginated.items.map(normalizeProjectItem),
    total: paginated.total,
  };
}

// ─── Projects ─────────────────────────────────────────────────────────────────

/** Liste allégée pour les listings / generateStaticParams */
export async function getProjects(): Promise<ProjectPreview[]> {
  const raw = await apiFetch<unknown>('/projects');
  return extractProjects(raw);
}

/** Slugs de tous les projets — utilisé par generateStaticParams */
export async function getAllProjectSlugs(): Promise<string[]> {
  const projects = await getProjects();
  return projects.map((p) => p.slug);
}

/** Projet complet avec contenu MDX */
export async function getProject(slug: string): Promise<Project> {
  return apiFetch<Project>(`/projects/${slug}`);
}

/**
 * Projets mis en avant pour la page d'accueil.
 * Résultat mis en cache et invalidable via revalidateTag('projects-list').
 */
export async function getFeaturedProjects(limit = 3): Promise<ProjectPreview[]> {
  const raw = await apiFetch<unknown>(
    `/projects?limit=${limit}&status=live`,
    { next: { tags: ['projects-list'] } },
  );
  return extractProjects(raw);
}

/**
 * Projets paginés avec total — utilisé par le Server Component de la galerie
 * pour construire le fallback SWR et éviter un flash au chargement.
 *
 * @param limit  Nombre de projets par page (défaut : 12 = PAGE_SIZE)
 * @param offset Décalage de départ (défaut : 0 = première page)
 */
export async function getProjectsPage(
  limit  = 12,
  offset = 0,
): Promise<PaginatedResult<ProjectPreview>> {
  const raw = await apiFetch<unknown>(
    `/projects?limit=${limit}&offset=${offset}`,
  );
  return normalizePaginatedProjects(raw);
}

/**
 * Liste de tous les tags disponibles, triés alphabétiquement.
 * Cache de 5 min — les tags changent peu souvent.
 */
export async function getProjectTags(): Promise<string[]> {
  const raw = await apiFetch<unknown>(
    '/projects/tags',
    { next: { revalidate: 300 } },
  );
  const tags = extractItems<string>(raw);
  return tags.sort((a, b) => a.localeCompare(b));
}

/**
 * Projets similaires au projet courant, basés sur les tags partagés.
 * - Exclut le projet en cours (par slug)
 * - Retourne au plus `limit` résultats
 * - Cache court (60 s) : les relations changent rarement mais peuvent évoluer
 */
export async function getRelatedProjects(
  slug: string,
  tags: string[],
  limit = 3,
): Promise<ProjectPreview[]> {
  if (tags.length === 0) return [];

  const qs = new URLSearchParams({ limit: String(limit + 1) });
  tags.slice(0, 3).forEach((t) => qs.append('tags', t));

  try {
    const raw = await apiFetch<unknown>(
      `/projects?${qs.toString()}`,
      { next: { revalidate: 60 } },
    );
    return extractProjects(raw)
      .filter((p) => p.slug !== slug)
      .slice(0, limit);
  } catch {
    return [];
  }
}

// ─── Skills ───────────────────────────────────────────────────────────────────

/**
 * Liste complète des compétences.
 * Cache CDN de 24h — peu de changements attendus.
 */
export async function getSkills(): Promise<Skill[]> {
  const raw = await apiFetch<unknown>(
    '/skills',
    { next: { revalidate: 86400 } },
  );
  return extractItems<Skill>(raw);
}
