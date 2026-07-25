/**
 * SkeletonCard — squelette animé pour ProjectCard (vue grille) ou ProjectListRow (vue liste).
 *
 * variant="card"  → colonne avec image 16:9, titre, tagline, pills, footer
 * variant="list"  → ligne horizontale avec thumbnail 80×60, titre, pills, date
 *
 * Exporté depuis components/ui/ pour être réutilisé dans :
 *   - loading.tsx (page /projects)
 *   - ProjectGrid (états de chargement)
 *   - tout composant qui affiche une liste de projets avant les données réelles
 */

// ─── Types ────────────────────────────────────────────────────────────────────

export interface SkeletonCardProps {
  /** Variante de rendu : card (grille) ou list (rangée) */
  variant?: 'card' | 'list';
  /** Délai d'animation pour décaler visuellement les squelettes */
  delay?: 'none' | 'short' | 'medium';
}

// ─── Constantes ───────────────────────────────────────────────────────────────

const DELAY_CLASS: Record<NonNullable<SkeletonCardProps['delay']>, string> = {
  none:   '',
  short:  '[animation-delay:150ms]',
  medium: '[animation-delay:300ms]',
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Barre pulsante simulant une ligne de texte */
function Bar({
  w,
  h = 'h-4',
  d = '',
  className = '',
}: {
  w: string;
  h?: string;
  d?: string;
  className?: string;
}) {
  return (
    <div
      className={`${h} ${w} animate-pulse rounded-md bg-gray-200 dark:bg-gray-700 ${d} ${className}`}
    />
  );
}

/** Pill pulsante simulant un badge ou tag */
function Pill({
  width,
  h = 'h-5',
  d = '',
}: {
  width: number;
  h?: string;
  d?: string;
}) {
  return (
    <div
      className={`${h} animate-pulse rounded-full bg-gray-100 dark:bg-gray-800 ${d}`}
      style={{ width: `${width}px` }}
    />
  );
}

// ─── Variante Grille ─────────────────────────────────────────────────────────

function CardVariant({ d }: { d: string }) {
  return (
    <div
      className="flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
      aria-hidden="true"
    >
      {/* Image 16:9 */}
      <div className={`aspect-video w-full animate-pulse bg-gray-200 dark:bg-gray-800 ${d}`} />

      <div className="flex flex-col gap-3 p-5">

        {/* Titre — 2 lignes */}
        <Bar w="w-3/4" h="h-5" d={d} />
        <Bar w="w-1/2" h="h-5" d={d} />

        {/* Tagline — 2 lignes */}
        <Bar w="w-full" h="h-4" d={d} className="bg-gray-100 dark:bg-gray-800" />
        <Bar w="w-4/5"  h="h-4" d={d} className="bg-gray-100 dark:bg-gray-800" />

        {/* Tags pills (3) */}
        <div className="flex gap-1.5">
          {[40, 52, 36].map((w) => (
            <Pill key={w} width={w} h="h-5" d={d} />
          ))}
        </div>

        {/* Stack pills (3) */}
        <div className="flex gap-1.5">
          {[56, 48, 44].map((w) => (
            <Pill key={w} width={w} h="h-5" d={d} />
          ))}
        </div>

        {/* Footer : date + 2 icônes */}
        <div className="mt-auto flex items-center justify-between border-t border-gray-100 pt-3 dark:border-gray-800">
          <Bar w="w-14" h="h-4" d={d} className="bg-gray-100 dark:bg-gray-800" />
          <div className="flex gap-1.5">
            <div
              className={`h-8 w-8 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800 ${d}`}
            />
            <div
              className={`h-8 w-8 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800 ${d}`}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Variante Liste ───────────────────────────────────────────────────────────

function ListVariant({ d }: { d: string }) {
  return (
    <div
      className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900 sm:gap-4"
      aria-hidden="true"
    >
      {/* Thumbnail 80×60 */}
      <div
        className={`h-[60px] w-20 shrink-0 animate-pulse rounded-lg bg-gray-200 dark:bg-gray-800 ${d}`}
      />

      {/* Titre + tagline */}
      <div className="min-w-0 flex-1 space-y-2">
        <Bar w="w-2/3" h="h-4" d={d} />
        <Bar w="w-full" h="h-3.5" d={d} className="bg-gray-100 dark:bg-gray-800" />
      </div>

      {/* Stack + tags pills (masqué sur mobile) */}
      <div className="hidden items-center gap-2 sm:flex">
        {[56, 44, 52].map((w) => (
          <Pill key={w} width={w} h="h-5" d={d} />
        ))}
        <div className="h-3 w-px bg-gray-200 dark:bg-gray-700" />
        {[40, 36].map((w) => (
          <Pill key={w} width={w} h="h-5" d={d} />
        ))}
      </div>

      {/* Badge statut (masqué sur mobile) */}
      <div className={`hidden h-5 w-12 animate-pulse rounded-full bg-gray-100 dark:bg-gray-800 sm:block ${d}`} />

      {/* Date (masquée sur mobile) */}
      <Bar w="w-14" h="h-4" d={d} className="hidden sm:block bg-gray-100 dark:bg-gray-800" />
    </div>
  );
}

// ─── Export principal ─────────────────────────────────────────────────────────

export default function SkeletonCard({
  variant = 'card',
  delay   = 'none',
}: SkeletonCardProps) {
  const d = DELAY_CLASS[delay];

  return variant === 'list'
    ? <ListVariant d={d} />
    : <CardVariant d={d} />;
}
