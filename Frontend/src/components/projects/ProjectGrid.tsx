'use client';

/**
 * ProjectGrid — gère l'affichage de la grille de projets et tous ses états.
 *
 * États gérés :
 *   1. Chargement initial   → 6 squelettes animés
 *   2. Chargement de plus   → cards existantes + rangée de 3 squelettes
 *   3. Erreur réseau        → message + bouton Réessayer (onRetry = mutate SWR)
 *   4. Aucun résultat       → message + Effacer filtres + suggestion assistant
 *   5. Résultats normaux    → grille 1/2/3 colonnes, fadeInUp staggeré, "Charger plus"
 *
 * Toggle vue grille / liste :
 *   - Persisté dans localStorage (clé "projects-view")
 *   - Initialisé via useEffect pour éviter le mismatch d'hydratation
 *   - Vue "liste" → ProjectListRow dans un flex-col gap-3
 *
 * Couplage assistant :
 *   L'état vide peut ouvrir le ChatWidget en dispatchant
 *   l'événement DOM `portfolio:open-chat` (découplé — le widget écoute cet event).
 */

import { useState, useEffect } from 'react';
import type { CSSProperties } from 'react';
import ProjectCard, { ProjectCardSkeleton } from '@/components/project/ProjectCard';
import ProjectListRow, { ProjectListRowSkeleton } from './ProjectListRow';
import type { ProjectListItem, ProjectFilters } from '@/hooks/useProjects';

// ─── Types ────────────────────────────────────────────────────────────────────

export type ViewMode = 'grid' | 'list';
const LS_KEY = 'projects-view';

export interface ProjectGridProps {
  projects:      ProjectListItem[];
  isLoading:     boolean;
  isError:       boolean;
  hasMore:       boolean;
  onLoadMore:    () => void;
  filters:       ProjectFilters;
  /**
   * Callback de re-fetch — passer `mutate` de `useSWRInfinite`.
   * Exposer `mutate` dans `useProjects` si ce n'est pas encore fait.
   */
  onRetry?:      () => void;
  /** Vide tous les filtres — affiché dans l'état vide si des filtres sont actifs */
  clearFilters?: () => void;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Délai de stagger par tranche de 6 éléments (= 1 rangée desktop en grille) */
function stagger(index: number): CSSProperties {
  return { animationDelay: `${(index % 6) * 50}ms` };
}

function hasActiveFilters(filters: ProjectFilters): boolean {
  return Object.values(filters).some(Boolean);
}

// ─── Icônes SVG ───────────────────────────────────────────────────────────────
// Style Tabler Icons : stroke-2, round caps/joins, viewport 24×24.

function IconLayoutGrid() {
  return (
    <svg
      viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      className="h-4 w-4" aria-hidden="true"
    >
      <rect x="3"  y="3"  width="7" height="7" rx="1" />
      <rect x="14" y="3"  width="7" height="7" rx="1" />
      <rect x="3"  y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </svg>
  );
}

function IconList() {
  return (
    <svg
      viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      className="h-4 w-4" aria-hidden="true"
    >
      <path d="M8 6h13M8 12h13M8 18h13" />
      <path d="M3 6h.01M3 12h.01M3 18h.01" />
    </svg>
  );
}

function IconWifiOff() {
  return (
    <svg
      viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
      className="h-12 w-12" aria-hidden="true"
    >
      <path d="M12 20h.01" />
      <path d="M8.5 16.429a5 5 0 0 1 7 0" />
      <path d="M5 12.859a10 10 0 0 1 5.17-2.69" />
      <path d="M19 12.859a10 10 0 0 0-2.007-1.523" />
      <path d="M2 8.82a15 15 0 0 1 4.177-2.643" />
      <path d="M22 8.82a15 15 0 0 0-11.288-3.764" />
      <line x1="2" y1="2" x2="22" y2="22" />
    </svg>
  );
}

function IconSearchOff() {
  return (
    <svg
      viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
      className="h-12 w-12" aria-hidden="true"
    >
      <circle cx="10" cy="10" r="7" />
      <path d="m21 21-6-6" />
      <path d="M7.5 10h5" />
    </svg>
  );
}

function IconArrowRight() {
  return (
    <svg
      viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      className="h-4 w-4 transition-transform group-hover/btn:translate-x-0.5"
      aria-hidden="true"
    >
      <path d="M5 12h14" /><path d="m12 5 7 7-7 7" />
    </svg>
  );
}

function IconChevronDown() {
  return (
    <svg
      viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      className="h-4 w-4 transition-transform group-hover/btn:translate-y-0.5"
      aria-hidden="true"
    >
      <path d="M12 5v14" /><path d="m19 12-7 7-7-7" />
    </svg>
  );
}

function IconRefresh() {
  return (
    <svg
      viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      className="h-4 w-4" aria-hidden="true"
    >
      <path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
      <path d="M3 21v-5h5" />
    </svg>
  );
}

// ─── Toggle vue grille / liste ────────────────────────────────────────────────

interface ViewToggleProps {
  view:     ViewMode;
  onChange: (v: ViewMode) => void;
}

function ViewToggle({ view, onChange }: ViewToggleProps) {
  return (
    <div
      role="group"
      aria-label="Mode d'affichage"
      className="flex rounded-lg border border-gray-200 bg-gray-50 p-0.5 dark:border-gray-700 dark:bg-gray-800/50"
    >
      {(
        [
          { value: 'grid' as const, label: 'Vue grille', Icon: IconLayoutGrid },
          { value: 'list' as const, label: 'Vue liste',  Icon: IconList       },
        ] as const
      ).map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          onClick={() => onChange(value)}
          aria-pressed={view === value}
          aria-label={label}
          className={`
            flex h-8 w-8 items-center justify-center rounded-md transition-colors
            ${view === value
              ? 'bg-white text-gray-900 shadow-sm dark:bg-gray-800 dark:text-white'
              : 'text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300'
            }
          `}
        >
          <Icon />
        </button>
      ))}
    </div>
  );
}

// ─── Bouton "Charger plus" (partagé grille + liste) ───────────────────────────

function LoadMoreButton({ onLoadMore }: { onLoadMore: () => void }) {
  return (
    <div className="flex justify-center">
      <button
        type="button"
        onClick={onLoadMore}
        className="
          group/btn inline-flex items-center gap-2
          rounded-xl border border-gray-200 bg-white
          px-6 py-3 text-sm font-medium text-gray-700 shadow-sm
          transition-all
          hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 hover:shadow-md
          dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300
          dark:hover:border-indigo-700 dark:hover:bg-indigo-900/20 dark:hover:text-indigo-300
        "
      >
        Charger plus de projets
        <IconChevronDown />
      </button>
    </div>
  );
}

// ─── État 1 : Squelette initial ───────────────────────────────────────────────

function InitialSkeleton({ view }: { view: ViewMode }) {
  const delays: Array<'none' | 'short' | 'medium'> = [
    'none', 'none', 'none',
    'short', 'short', 'medium',
  ];

  if (view === 'list') {
    return (
      <div
        className="flex flex-col gap-3"
        aria-busy="true"
        aria-label="Chargement des projets…"
      >
        {delays.map((delay, i) => (
          <ProjectListRowSkeleton key={i} delay={delay} />
        ))}
      </div>
    );
  }

  return (
    <div
      className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
      aria-busy="true"
      aria-label="Chargement des projets…"
    >
      {delays.map((delay, i) => (
        <ProjectCardSkeleton key={i} delay={delay} />
      ))}
    </div>
  );
}

// ─── État 3 : Erreur ──────────────────────────────────────────────────────────

function ErrorState({ onRetry }: { onRetry?: () => void }) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-6 py-24 text-center"
      role="alert"
    >
      <span className="flex h-20 w-20 items-center justify-center rounded-full bg-red-50 text-red-400 dark:bg-red-900/20 dark:text-red-400">
        <IconWifiOff />
      </span>
      <div className="max-w-sm">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          Impossible de charger les projets
        </h3>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Une erreur est survenue lors de la récupération des données.
          Vérifie ta connexion et réessaie.
        </p>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="
            inline-flex items-center gap-2 rounded-xl
            border border-gray-200 bg-white
            px-5 py-2.5 text-sm font-medium text-gray-700 shadow-sm
            transition-colors hover:bg-gray-50
            dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800
          "
        >
          <IconRefresh />
          Réessayer
        </button>
      )}
    </div>
  );
}

// ─── État 4 : Aucun résultat ──────────────────────────────────────────────────

interface EmptyStateProps {
  filters:       ProjectFilters;
  clearFilters?: () => void;
}

function EmptyState({ filters, clearFilters }: EmptyStateProps) {
  const filtersActive = hasActiveFilters(filters);

  return (
    <div className="flex flex-col items-center justify-center gap-6 py-24 text-center">
      <span className="flex h-20 w-20 items-center justify-center rounded-full bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-500">
        <IconSearchOff />
      </span>
      <div className="max-w-sm">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          Aucun projet ne correspond à ces filtres
        </h3>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Essaie d&apos;ajuster tes critères de recherche ou de supprimer certains filtres.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        {filtersActive && clearFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="
              inline-flex items-center gap-2 rounded-xl
              border border-gray-200 bg-white
              px-5 py-2.5 text-sm font-medium text-gray-700 shadow-sm
              transition-colors hover:bg-gray-50
              dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800
            "
          >
            Effacer les filtres
          </button>
        )}
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('portfolio:open-chat'))}
          className="
            group/btn inline-flex items-center gap-2
            rounded-xl bg-indigo-600 px-5 py-2.5
            text-sm font-medium text-white shadow-sm
            transition-colors hover:bg-indigo-700
          "
        >
          Demande à l&apos;assistant
          <IconArrowRight />
        </button>
      </div>
    </div>
  );
}

// ─── Vue grille (état 5) ──────────────────────────────────────────────────────

interface ContentProps {
  projects:   ProjectListItem[];
  isLoading:  boolean;
  hasMore:    boolean;
  onLoadMore: () => void;
}

function CardGrid({ projects, isLoading, hasMore, onLoadMore }: ContentProps) {
  const isLoadingMore = isLoading && projects.length > 0;

  return (
    <div className="flex flex-col gap-10">
      <div
        className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
        aria-live="polite"
        aria-atomic="false"
      >
        {projects.map((project, i) => (
          <div key={project.slug} className="animate-fade-in-up" style={stagger(i)}>
            <ProjectCard project={project} priorityImage={i < 3} />
          </div>
        ))}
        {/* État 2 : squelettes pour loadMore en grille */}
        {isLoadingMore && (
          <>
            <ProjectCardSkeleton delay="none" />
            <ProjectCardSkeleton delay="short" />
            <ProjectCardSkeleton delay="medium" />
          </>
        )}
      </div>
      {hasMore && !isLoading && <LoadMoreButton onLoadMore={onLoadMore} />}
    </div>
  );
}

// ─── Vue liste (état 5 alternatif) ───────────────────────────────────────────

function RowList({ projects, isLoading, hasMore, onLoadMore }: ContentProps) {
  const isLoadingMore = isLoading && projects.length > 0;

  return (
    <div className="flex flex-col gap-10">
      <div
        className="flex flex-col gap-3"
        aria-live="polite"
        aria-atomic="false"
      >
        {projects.map((project, i) => (
          <div key={project.slug} className="animate-fade-in-up" style={stagger(i)}>
            <ProjectListRow project={project} />
          </div>
        ))}
        {/* État 2 : squelettes pour loadMore en liste */}
        {isLoadingMore && (
          <>
            <ProjectListRowSkeleton delay="none" />
            <ProjectListRowSkeleton delay="short" />
            <ProjectListRowSkeleton delay="medium" />
          </>
        )}
      </div>
      {hasMore && !isLoading && <LoadMoreButton onLoadMore={onLoadMore} />}
    </div>
  );
}

// ─── Composant principal ──────────────────────────────────────────────────────

export default function ProjectGrid({
  projects,
  isLoading,
  isError,
  hasMore,
  onLoadMore,
  filters,
  onRetry,
  clearFilters,
}: ProjectGridProps) {

  // ── Vue persistée dans localStorage ─────────────────────────────────────
  //
  // Initialisée à 'grid' côté serveur (SSR / hydratation) pour éviter
  // tout mismatch. L'useEffect lit localStorage après hydratation.
  const [view, setView] = useState<ViewMode>('grid');

  useEffect(() => {
    const saved = localStorage.getItem(LS_KEY);
    if (saved === 'grid' || saved === 'list') {
      setView(saved);
    }
  }, []);

  function handleViewChange(v: ViewMode) {
    setView(v);
    try {
      localStorage.setItem(LS_KEY, v);
    } catch {
      // Accès localStorage refusé (mode privé strict, etc.) — on continue sans persister
    }
  }

  // ── Détermination de l'état ──────────────────────────────────────────────

  const isInitialLoad = isLoading && projects.length === 0;
  const isEmpty       = !isLoading && !isError && projects.length === 0;

  // ── États sans toggle (loading initial + erreur) ─────────────────────────

  if (isInitialLoad) {
    return <InitialSkeleton view={view} />;
  }

  if (isError) {
    return <ErrorState onRetry={onRetry} />;
  }

  // ── États avec toggle (vide + résultats) ─────────────────────────────────

  return (
    <div className="flex flex-col gap-6">

      {/* Toggle vue — haut droite */}
      <div className="flex items-center justify-end">
        <ViewToggle view={view} onChange={handleViewChange} />
      </div>

      {/* Contenu */}
      {isEmpty ? (
        <EmptyState filters={filters} clearFilters={clearFilters} />
      ) : view === 'grid' ? (
        <CardGrid
          projects={projects}
          isLoading={isLoading}
          hasMore={hasMore}
          onLoadMore={onLoadMore}
        />
      ) : (
        <RowList
          projects={projects}
          isLoading={isLoading}
          hasMore={hasMore}
          onLoadMore={onLoadMore}
        />
      )}
    </div>
  );
}
