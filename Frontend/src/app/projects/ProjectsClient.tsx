'use client';

/**
 * ProjectsClient — partie interactive de la page galerie.
 *
 * Rôles :
 *   1. Fournit le fallback SWR via <SWRConfig> pour éviter un round-trip
 *      réseau au premier rendu (les données initiales viennent du Server Component).
 *   2. Monte useProjects() qui lit useSearchParams() pour restaurer
 *      automatiquement les filtres depuis l'URL (liens filtrés partageables).
 *   3. Orchestre FilterBar + ProjectGrid en leur passant les données du hook.
 *
 * Architecture Server / Client :
 *   Server Component (page.tsx)
 *     ├─ fetch tags          → pré-rempli dans FilterBar (pas de flash)
 *     ├─ fetch page 1        → fallback SWR (pas de spinner au premier rendu)
 *     └─ <Suspense>          → requis par useSearchParams dans useProjects
 *          └─ ProjectsClient (ce fichier)
 *               └─ <SWRConfig fallback={...}>
 *                    └─ ProjectsInner
 *                         ├─ FilterBar
 *                         └─ ProjectGrid
 *
 * Restauration des filtres URL :
 *   useProjects() appelle useSearchParams() — les filtres présents dans
 *   l'URL (/projects?status=live&tags=react) sont lus automatiquement
 *   dès le montage du composant, sans code supplémentaire ici.
 *   Si un filtre est actif, SWR ignorera le fallback (clés différentes)
 *   et fera un fetch filtré.
 */

import { SWRConfig } from 'swr';
import { useProjects, PROJECTS_FALLBACK_KEY } from '@/hooks/useProjects';
import FilterBar from '@/components/projects/FilterBar';
import ProjectGrid from '@/components/projects/ProjectGrid';
import type { PaginatedResult } from '@/lib/api';
import type { ProjectPreview } from '@/types/project';

// ─── Types ────────────────────────────────────────────────────────────────────

interface ProjectsClientProps {
  /** Tags pré-fetchés côté serveur — passés directement à FilterBar */
  tags:        string[];
  /**
   * Première page de projets pré-fetchée côté serveur.
   * Injectée dans le fallback SWR pour que useProjects() retourne
   * des données immédiates sans fetch client au premier rendu.
   */
  initialData: PaginatedResult<ProjectPreview>;
}

// ─── Composant wrapper SWR ────────────────────────────────────────────────────

export default function ProjectsClient({ tags, initialData }: ProjectsClientProps) {
  return (
    <SWRConfig
      value={{
        fallback: {
          /**
           * La clé doit correspondre exactement à ce que buildApiUrl() produit
           * pour la page 0 avec des filtres vides : /api/projects?limit=12&offset=0
           */
          [PROJECTS_FALLBACK_KEY]: initialData,
        },
      }}
    >
      <ProjectsInner tags={tags} />
    </SWRConfig>
  );
}

// ─── Composant interne — consomme useProjects ─────────────────────────────────

function ProjectsInner({ tags }: { tags: string[] }) {
  const {
    projects,
    total,
    isLoading,
    isError,
    filters,
    hasMore,
    setFilter,
    clearFilters,
    loadMore,
    mutate,
  } = useProjects();

  /**
   * Nombre de filtres actifs — utilisé par FilterBar (badge "Effacer")
   * et ProjectGrid (bouton "Effacer les filtres" dans l'état vide).
   * Chaque clé non vide compte pour 1, même si `tags` contient plusieurs valeurs.
   */
  const activeCount = Object.values(filters).filter(Boolean).length;

  return (
    <div className="flex flex-col gap-8">
      <FilterBar
        filters={filters}
        setFilter={setFilter}
        clearFilters={clearFilters}
        tags={tags}
        totalCount={total}
        activeCount={activeCount}
      />

      <ProjectGrid
        projects={projects}
        isLoading={isLoading}
        isError={isError}
        hasMore={hasMore}
        onLoadMore={loadMore}
        filters={filters}
        onRetry={mutate}
        clearFilters={clearFilters}
      />
    </div>
  );
}
