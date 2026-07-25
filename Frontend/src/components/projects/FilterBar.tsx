'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useDebounce } from '@/hooks/useDebounce';
import type { ProjectFilters, FilterKey } from '@/hooks/useProjects';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface FilterBarProps {
  /** Filtres actifs, synchronisés avec l'URL par useProjects */
  filters:      ProjectFilters;
  setFilter:    (key: FilterKey, value: string) => void;
  clearFilters: () => void;
  /** Liste exhaustive de tous les tags disponibles (fetchée par le parent) */
  tags:         string[];
  /** Nombre total de projets après filtrage (affiché en temps réel) */
  totalCount:   number;
  /** Nombre de filtres actifs — badge sur "Effacer les filtres" */
  activeCount:  number;
}

// ─── Constantes ───────────────────────────────────────────────────────────────

const STATUS_OPTIONS = [
  { label: 'Tous',     value: '' },
  { label: 'Live',     value: 'live' },
  { label: 'En cours', value: 'wip' },      // backend value: 'wip' (pas 'in_progress')
  { label: 'Archivé',  value: 'archived' },
] as const;

const SORT_OPTIONS = [
  { label: 'Plus récents', value: '' },
  { label: 'Plus anciens', value: 'oldest' },
  { label: 'A → Z',        value: 'alpha_asc' },
  { label: 'Z → A',        value: 'alpha_desc' },
] as const;

/** Nombre de tags visibles avant expansion */
const MAX_VISIBLE_TAGS    = 8;
const SEARCH_DEBOUNCE_MS  = 400;

// ─── Helpers tags ─────────────────────────────────────────────────────────────

function parseActiveTags(tagsParam: string): Set<string> {
  return new Set(tagsParam.split(',').filter(Boolean));
}

function serializeTags(active: Set<string>): string {
  return Array.from(active).join(',');
}

// ─── Icônes SVG inline ────────────────────────────────────────────────────────

function IconSearch({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round"
      className={className} aria-hidden="true"
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.35-4.35" />
    </svg>
  );
}

function IconX({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round"
      className={className} aria-hidden="true"
    >
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

function IconChevronDown({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round"
      className={className} aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

// ─── Composant principal ──────────────────────────────────────────────────────

export default function FilterBar({
  filters,
  setFilter,
  clearFilters,
  tags,
  totalCount,
  activeCount,
}: FilterBarProps) {

  // ── 1. Barre de recherche avec debounce ─────────────────────────────────
  //
  // Principe :
  //   • localSearch  → état local, mis à jour à chaque frappe (réactivité immédiate)
  //   • debouncedSearch → valeur stable après 400ms → poussée vers l'URL
  //   • lastPushedRef  → référence sur la dernière valeur que NOUS avons poussée
  //                      → distingue les changements internes des changements externes
  //                         (navigation arrière, clearFilters, etc.)

  const [localSearch, setLocalSearch] = useState(filters.search);
  const debouncedSearch = useDebounce(localSearch, SEARCH_DEBOUNCE_MS);
  const lastPushedRef   = useRef<string>(filters.search);

  // Pousse la valeur debouncée vers l'URL dès qu'elle se stabilise
  useEffect(() => {
    if (debouncedSearch === lastPushedRef.current) return;
    lastPushedRef.current = debouncedSearch;
    setFilter('search', debouncedSearch);
  }, [debouncedSearch, setFilter]);

  // Synchronise l'input local quand filters.search change de l'extérieur
  // (ex : clearFilters, navigation arrière/avant dans l'historique)
  useEffect(() => {
    if (filters.search === lastPushedRef.current) return; // on a initié ce changement
    lastPushedRef.current = filters.search;
    setLocalSearch(filters.search);
  }, [filters.search]);

  // ── 2. Tags — multi-sélection ───────────────────────────────────────────

  const activeTags = parseActiveTags(filters.tags);

  const toggleTag = useCallback((tag: string) => {
    const next = parseActiveTags(filters.tags); // re-parse pour lire la valeur fraîche
    if (next.has(tag)) next.delete(tag);
    else next.add(tag);
    setFilter('tags', serializeTags(next));
  }, [filters.tags, setFilter]);

  // Expansion du panneau tags
  const [showAllTags, setShowAllTags] = useState(false);

  // Auto-expand si un tag actif dépasse la limite visible
  const hasActiveHiddenTag = tags.slice(MAX_VISIBLE_TAGS).some((t) => activeTags.has(t));
  const isExpanded  = showAllTags || hasActiveHiddenTag;
  const visibleTags = isExpanded ? tags : tags.slice(0, MAX_VISIBLE_TAGS);
  const hiddenCount = tags.length - MAX_VISIBLE_TAGS;

  // ── Rendu ───────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-5">

      {/* ══ Ligne 1 : Recherche · Tri · Compteur ══════════════════════════ */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">

        {/* Barre de recherche */}
        <div className="relative flex-1">
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center">
            <IconSearch className="h-4 w-4 text-gray-400" />
          </span>
          <input
            type="text"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Rechercher un projet…"
            aria-label="Rechercher un projet"
            className="
              w-full rounded-xl border border-gray-200 bg-white
              py-2.5 pl-10 pr-9
              text-sm text-gray-900 shadow-sm
              placeholder:text-gray-400
              focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20
              dark:border-gray-700 dark:bg-gray-900 dark:text-white
              dark:placeholder:text-gray-500 dark:focus:border-indigo-500 dark:focus:ring-indigo-500/20
            "
          />
          {localSearch && (
            <button
              type="button"
              onClick={() => setLocalSearch('')}
              aria-label="Effacer la recherche"
              className="
                absolute inset-y-0 right-3 flex items-center
                text-gray-400 transition-colors hover:text-gray-700
                dark:hover:text-gray-200
              "
            >
              <IconX className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Tri — select natif stylé */}
        <div className="relative sm:w-44">
          <select
            value={filters.sort}
            onChange={(e) => setFilter('sort', e.target.value)}
            aria-label="Trier les projets"
            className="
              w-full appearance-none rounded-xl border border-gray-200 bg-white
              py-2.5 pl-4 pr-9
              text-sm text-gray-700 shadow-sm
              focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20
              dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300
              dark:focus:border-indigo-500 dark:focus:ring-indigo-500/20
            "
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center">
            <IconChevronDown className="h-4 w-4 text-gray-400" />
          </span>
        </div>

        {/* Compteur + Effacer */}
        <div className="flex shrink-0 items-center gap-3">
          <p
            className="whitespace-nowrap text-sm text-gray-500 dark:text-gray-400"
            aria-live="polite"
            aria-atomic="true"
          >
            <span className="font-semibold text-gray-900 dark:text-white">
              {totalCount}
            </span>{' '}
            {totalCount === 1 ? 'projet' : 'projets'}
          </p>

          {activeCount > 0 && (
            <button
              type="button"
              onClick={clearFilters}
              className="
                inline-flex items-center gap-1.5 rounded-lg
                border border-red-200 bg-red-50
                px-3 py-1.5 text-xs font-medium text-red-700
                transition-colors hover:bg-red-100
                dark:border-red-900/40 dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/30
              "
            >
              <IconX className="h-3 w-3" />
              Effacer les filtres
              <span
                className="
                  flex h-4 w-4 items-center justify-center rounded-full
                  bg-red-200 text-[10px] font-bold leading-none text-red-800
                  dark:bg-red-800 dark:text-red-100
                "
                aria-label={`${activeCount} filtre${activeCount > 1 ? 's' : ''} actif${activeCount > 1 ? 's' : ''}`}
              >
                {activeCount}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* ══ Ligne 2 : Statut ════════════════════════════════════════════════ */}
      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Filtrer par statut"
      >
        {STATUS_OPTIONS.map((opt) => {
          const isActive = filters.status === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => setFilter('status', opt.value)}
              aria-pressed={isActive}
              className={`
                rounded-full px-4 py-1.5 text-sm font-medium transition-colors
                ${isActive
                  ? 'bg-violet-600 text-white shadow-sm dark:bg-violet-500'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700'
                }
              `}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* ══ Ligne 3 : Tags ══════════════════════════════════════════════════ */}
      {tags.length > 0 && (
        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Filtrer par tag"
        >
          {visibleTags.map((tag) => {
            const isActive = activeTags.has(tag);
            return (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                aria-pressed={isActive}
                className={`
                  inline-flex items-center gap-1 rounded-full border
                  px-3 py-1 text-xs font-medium transition-colors
                  ${isActive
                    ? 'border-teal-500 bg-teal-500 text-white dark:border-teal-400 dark:bg-teal-600'
                    : `border-gray-200 bg-gray-50 text-gray-600
                       hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700
                       dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400
                       dark:hover:border-teal-700 dark:hover:bg-teal-900/20 dark:hover:text-teal-300`
                  }
                `}
              >
                #{tag}
                {isActive && <IconX className="h-2.5 w-2.5" />}
              </button>
            );
          })}

          {/* "Afficher N autres…" */}
          {tags.length > MAX_VISIBLE_TAGS && !isExpanded && (
            <button
              type="button"
              onClick={() => setShowAllTags(true)}
              className="
                inline-flex items-center rounded-full
                border border-dashed border-gray-300
                px-3 py-1 text-xs text-gray-500
                transition-colors hover:border-gray-400 hover:text-gray-600
                dark:border-gray-600 dark:text-gray-500 dark:hover:border-gray-500 dark:hover:text-gray-400
              "
            >
              + {hiddenCount} autre{hiddenCount > 1 ? 's' : ''}…
            </button>
          )}

          {/* "Réduire" — visible seulement si l'expansion n'est pas forcée par un tag actif caché */}
          {isExpanded && !hasActiveHiddenTag && tags.length > MAX_VISIBLE_TAGS && (
            <button
              type="button"
              onClick={() => setShowAllTags(false)}
              className="
                inline-flex items-center rounded-full
                border border-dashed border-gray-300
                px-3 py-1 text-xs text-gray-500
                transition-colors hover:border-gray-400 hover:text-gray-600
                dark:border-gray-600 dark:text-gray-500 dark:hover:border-gray-500
              "
            >
              Réduire
            </button>
          )}
        </div>
      )}
    </div>
  );
}
