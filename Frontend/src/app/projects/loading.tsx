/**
 * loading.tsx — squelette de la page /projects.
 *
 * Affiché par Next.js pendant que le Server Component (page.tsx) récupère
 * les données initiales (tags + première page de projets).
 * En pratique très court (< 300 ms si le backend répond vite)
 * mais essentiel pour éviter le flash blanc sur les connexions lentes.
 *
 * Convention : pas de texte, que des blocs de couleur neutre + animate-pulse.
 */

// ─── Aliases utilitaires ──────────────────────────────────────────────────────

function Pulse({ className, style }: {
  className: string;
  style?: { width?: string; height?: string };
}) {
  return (
    <div
      className={`animate-pulse rounded-md bg-gray-200 dark:bg-gray-800 ${className}`}
      style={style}
      aria-hidden="true"
    />
  );
}

function PulsePill({
  className,
  style,
}: {
  className: string;
  style?: { width?: string };
}) {
  return (
    <div
      className={`animate-pulse rounded-full bg-gray-200 dark:bg-gray-800 ${className}`}
      style={style}
      aria-hidden="true"
    />
  );
}

// ─── Sections ─────────────────────────────────────────────────────────────────

/** Simule le <header> H1 + sous-titre de la page */
function HeaderSkeleton() {
  return (
    <div className="mb-12 space-y-3">
      <Pulse className="h-10 w-56 sm:h-12 sm:w-72" />
      <Pulse className="h-5 w-80 max-w-full bg-gray-100 dark:bg-gray-700/60" />
    </div>
  );
}

/** Simule la FilterBar : 3 lignes (search+sort, statuts, tags) + toggle vue */
function FilterBarSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-hidden="true">

      {/* Ligne 1 : recherche + tri + compteur + toggle */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {/* Input de recherche */}
        <Pulse className="h-11 flex-1 rounded-xl" />

        {/* Select tri */}
        <Pulse className="h-11 rounded-xl sm:w-44" />

        {/* Compteur + toggle */}
        <div className="flex shrink-0 items-center gap-3">
          <Pulse className="h-5 w-20 bg-gray-100 dark:bg-gray-700/60" />
          {/* ViewToggle : 2 boutons carrés */}
          <div className="flex rounded-lg border border-gray-200 p-0.5 dark:border-gray-700">
            <Pulse className="h-8 w-8 rounded-md" />
            <Pulse className="h-8 w-8 rounded-md" />
          </div>
        </div>
      </div>

      {/* Ligne 2 : pills de statut (Tous, Live, En cours, Archivé) */}
      <div className="flex flex-wrap gap-2">
        {[56, 44, 76, 68].map((w, i) => (
          <PulsePill key={i} className="h-8" style={{ width: `${w}px` }} />
        ))}
      </div>

      {/* Ligne 3 : pills de tags (simulées, moins larges) */}
      <div className="flex flex-wrap gap-2">
        {[52, 44, 60, 40, 56, 48, 36, 52].map((w, i) => (
          <PulsePill
            key={i}
            className="h-6 bg-gray-100 dark:bg-gray-700/60"
            style={{ width: `${w}px` }}
          />
        ))}
      </div>
    </div>
  );
}

/** Simule une ProjectCard (16/9 + title + tagline + pills + footer) */
function CardSkeleton({ delay }: { delay: 'none' | 'short' | 'medium' }) {
  const d = {
    none:   '',
    short:  '[animation-delay:150ms]',
    medium: '[animation-delay:300ms]',
  }[delay];

  return (
    <div
      className="flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
      aria-hidden="true"
    >
      {/* Image 16:9 */}
      <div className={`aspect-video w-full animate-pulse bg-gray-200 dark:bg-gray-800 ${d}`} />

      <div className="flex flex-col gap-3 p-5">
        {/* Titre (2 lignes) */}
        <div className={`h-5 w-3/4 animate-pulse rounded-md bg-gray-200 dark:bg-gray-700 ${d}`} />
        <div className={`h-5 w-1/2 animate-pulse rounded-md bg-gray-200 dark:bg-gray-700 ${d}`} />

        {/* Tagline (2 lignes) */}
        <div className={`h-4 w-full animate-pulse rounded-md bg-gray-100 dark:bg-gray-800 ${d}`} />
        <div className={`h-4 w-4/5 animate-pulse rounded-md bg-gray-100 dark:bg-gray-800 ${d}`} />

        {/* Tags pills */}
        <div className="flex gap-1.5">
          {[40, 52, 36].map((w) => (
            <div
              key={w}
              style={{ width: `${w}px` }}
              className={`h-5 animate-pulse rounded-full bg-gray-100 dark:bg-gray-800 ${d}`}
            />
          ))}
        </div>

        {/* Stack pills */}
        <div className="flex gap-1.5">
          {[56, 48, 44].map((w) => (
            <div
              key={w}
              style={{ width: `${w}px` }}
              className={`h-5 animate-pulse rounded-full bg-gray-100 dark:bg-gray-800 ${d}`}
            />
          ))}
        </div>

        {/* Footer : date + 2 icônes */}
        <div className="mt-auto flex items-center justify-between border-t border-gray-100 pt-3 dark:border-gray-800">
          <div className={`h-4 w-14 animate-pulse rounded-md bg-gray-100 dark:bg-gray-800 ${d}`} />
          <div className="flex gap-1.5">
            <div className={`h-8 w-8 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800 ${d}`} />
            <div className={`h-8 w-8 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800 ${d}`} />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Grille de 6 cards skeleton */
function GridSkeleton() {
  const delays: Array<'none' | 'short' | 'medium'> = [
    'none', 'none', 'none',
    'short', 'short', 'medium',
  ];
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {delays.map((d, i) => (
        <CardSkeleton key={i} delay={d} />
      ))}
    </div>
  );
}

// ─── Export principal ─────────────────────────────────────────────────────────

export default function ProjectsLoading() {
  return (
    <div className="mx-auto max-w-screen-xl px-4 py-12 sm:px-6 lg:px-8">
      <HeaderSkeleton />

      <div className="flex flex-col gap-8">
        <FilterBarSkeleton />
        <GridSkeleton />
      </div>
    </div>
  );
}
