'use client';

/**
 * useProjects — hook client de récupération et filtrage des projets.
 *
 * Synchro URL :
 *   Les filtres (status, tags, search, sort) sont stockés dans les query params
 *   → les URLs sont bookmarkables et partageables.
 *
 *   Important : le composant consommateur doit être enveloppé dans
 *   <Suspense> car useSearchParams() lit les params côté client.
 *
 * Pagination :
 *   useSWRInfinite gère l'accumulation page par page.
 *   loadMore() charge la page suivante ; les résultats s'ajoutent à la liste.
 *   Lorsque les filtres changent, on revient automatiquement à la page 1.
 */

import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import useSWRInfinite from 'swr/infinite';
import type { ProjectPreview } from '@/types/project';

// ─── Types exportés ───────────────────────────────────────────────────────────

/** Alias : même shape que ProjectPreview, renommé pour l'API publique du hook */
export type ProjectListItem = ProjectPreview;

/** Clés de filtre supportées */
export type FilterKey = 'status' | 'tags' | 'search' | 'sort';

export interface ProjectFilters {
  status: string; // ex: "live" | "in_progress" | ""
  tags:   string; // ex: "fastapi,react" (virgule-séparés)
  search: string; // texte libre
  sort:   string; // ex: "date" | "title" | ""
}

export interface UseProjectsResult {
  /** Liste accumulée de tous les projets chargés (pages 1…N) */
  projects:     ProjectListItem[];
  /** Nombre total de projets (selon le backend) */
  total:        number;
  /** Chargement en cours (première page ou filtre changé) */
  isLoading:    boolean;
  /** Erreur de réseau ou backend */
  isError:      boolean;
  /** Filtres actifs (synchronisés avec l'URL) */
  filters:      ProjectFilters;
  /** true si une prochaine page peut être chargée */
  hasMore:      boolean;
  /**
   * Met à jour un filtre et met à jour l'URL via router.replace().
   * Remet automatiquement la liste à la page 1.
   */
  setFilter:    (key: FilterKey, value: string) => void;
  /** Vide tous les filtres et revient à la page 1 */
  clearFilters: () => void;
  /**
   * Charge la page suivante (+ PAGE_SIZE projets).
   * Correspond à « incrémente l'offset de PAGE_SIZE ».
   */
  loadMore: () => void;
  /**
   * Re-fetche toutes les pages — équivalent de mutate() de SWR.
   * Passer comme `onRetry` à ProjectGrid pour le bouton Réessayer.
   */
  mutate:   () => void;
}

// ─── Constantes internes ──────────────────────────────────────────────────────

/** Nombre de projets par page */
const PAGE_SIZE = 12;

/**
 * Clé SWR de la première page sans filtre.
 * Exportée pour que le Server Component puisse pré-remplir le fallback SWR
 * et éviter un round-trip réseau au premier rendu.
 *
 * Doit correspondre exactement à ce que buildApiUrl() retourne pour
 * { status:'', tags:'', search:'', sort:'' } et offset=0.
 */
export const PROJECTS_FALLBACK_KEY = `/api/projects?limit=${PAGE_SIZE}&offset=0`;

// ─── Forme de la réponse de l'API Route ──────────────────────────────────────

interface ProjectsApiResponse {
  items: ProjectListItem[];
  /** Total côté serveur (avant pagination) */
  total: number;
}

// ─── Fetcher SWR ─────────────────────────────────────────────────────────────

async function fetcher(url: string): Promise<ProjectsApiResponse> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`[useProjects] HTTP ${res.status} — ${url}`);
  return res.json() as Promise<ProjectsApiResponse>;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Sérialise les filtres + offset en URL de l'API Route interne */
function buildApiUrl(filters: ProjectFilters, offset: number): string {
  const params = new URLSearchParams();
  if (filters.status) params.set('status', filters.status);
  if (filters.tags)   params.set('tags',   filters.tags);
  if (filters.search) params.set('search', filters.search);
  if (filters.sort)   params.set('sort',   filters.sort);
  params.set('limit',  String(PAGE_SIZE));
  params.set('offset', String(offset));
  return `/api/projects?${params.toString()}`;
}

// ─── Hook principal ───────────────────────────────────────────────────────────

export function useProjects(): UseProjectsResult {
  const router       = useRouter();
  const pathname     = usePathname();
  const searchParams = useSearchParams();

  // ── 1. Filtres lus depuis l'URL ──────────────────────────────────────────
  //
  // Mémoïsé : ne change que lorsque les params d'URL changent réellement.
  const filters = useMemo<ProjectFilters>(() => ({
    status: searchParams.get('status') ?? '',
    tags:   searchParams.get('tags')   ?? '',
    search: searchParams.get('search') ?? '',
    sort:   searchParams.get('sort')   ?? '',
  }), [searchParams]);

  // ── 2. Clé SWR par page ─────────────────────────────────────────────────
  //
  // getKey change quand filters change → useSWRInfinite refetch depuis p.0.
  // Condition d'arrêt : la page précédente a moins de PAGE_SIZE items
  // (page partielle = dernière page).
  const getKey = useCallback(
    (
      pageIndex:        number,
      previousPageData: ProjectsApiResponse | null,
    ): string | null => {
      // Arrêt : page précédente vide ou incomplète → plus de données
      if (
        previousPageData !== null &&
        previousPageData.items.length < PAGE_SIZE
      ) {
        return null;
      }
      return buildApiUrl(filters, pageIndex * PAGE_SIZE);
    },
    [filters],
  );

  // ── 3. Fetch infini ──────────────────────────────────────────────────────
  const {
    data:        pages,
    setSize,
    isLoading,
    error,
    isValidating,
    mutate:      swrMutate,
  } = useSWRInfinite<ProjectsApiResponse>(getKey, fetcher, {
    revalidateOnFocus:   false,
    keepPreviousData:    true,   // évite le flash blanc lors du changement de filtre
    revalidateFirstPage: false,  // n'invalide pas p.0 quand on charge p.1+
  });

  // ── 4. Retour à la page 1 quand les filtres changent ────────────────────
  //
  // useSWRInfinite ne reset pas `size` automatiquement quand getKey change.
  // On le fait manuellement pour éviter de recharger N pages avec les
  // nouveaux filtres.
  const prevFiltersRef = useRef<string>(JSON.stringify(filters));
  useEffect(() => {
    const current = JSON.stringify(filters);
    if (prevFiltersRef.current !== current) {
      prevFiltersRef.current = current;
      setSize(1);
    }
  }, [filters, setSize]);

  // ── 5. Données dérivées ──────────────────────────────────────────────────

  /** Liste plate de tous les projets chargés (pages 1…size) */
  const projects = useMemo(
    () => pages?.flatMap((page) => page.items) ?? [],
    [pages],
  );

  /** Total renvoyé par le backend (page 0 fait autorité) */
  const total = pages?.[0]?.total ?? 0;

  /**
   * La dernière page connue est-elle pleine ?
   * Si oui → il peut en exister une autre.
   * Si non (page partielle ou vide) → getKey retournera null → pas de bouton.
   */
  const lastPage = pages?.[pages.length - 1];
  const hasMore  =
    !!lastPage &&
    lastPage.items.length >= PAGE_SIZE &&
    !isValidating;

  // ── 6. Actions ────────────────────────────────────────────────────────────

  /**
   * Met à jour un filtre dans l'URL (router.replace → pas d'entrée
   * d'historique). La valeur vide supprime le param.
   */
  const setFilter = useCallback(
    (key: FilterKey, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
      // scroll:false → on ne remonte pas en haut lors du filtrage
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [searchParams, router, pathname],
  );

  /** Vide tous les filtres → retour à l'URL racine de la page */
  const clearFilters = useCallback(() => {
    router.replace(pathname, { scroll: false });
  }, [router, pathname]);

  /**
   * Charge la page suivante.
   * Équivalent à « incrémente l'offset de PAGE_SIZE » — mais délégué à
   * useSWRInfinite qui gère correctement le cache et la déduplication.
   */
  const loadMore = useCallback(() => {
    setSize((s) => s + 1);
  }, [setSize]);

  /** Re-fetche toutes les pages — wrappé pour exposer () => void */
  const mutate = useCallback(() => {
    void swrMutate();
  }, [swrMutate]);

  // ── 7. Résultat ──────────────────────────────────────────────────────────

  return {
    projects,
    total,
    // isLoading = true pour la première page / quand pages n'est pas encore défini
    isLoading:  isLoading || (isValidating && !pages),
    isError:    !!error,
    filters,
    hasMore,
    setFilter,
    clearFilters,
    loadMore,
    mutate,
  };
}
