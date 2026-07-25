'use client';

/**
 * EmptyState — état vide générique.
 *
 * Affiché quand aucun projet ne correspond aux filtres actifs (ProjectGrid),
 * mais réutilisable dans n'importe quel contexte « liste vide ».
 *
 * Props :
 *   title        — titre principal (ex : "Aucun projet trouvé")
 *   description  — texte explicatif sous le titre
 *   action       — callback du bouton optionnel
 *   actionLabel  — libellé du bouton (requis si action est fourni)
 *   icon         — override de l'icône SVG (défaut : dossier barré)
 */

// ─── Icône par défaut : dossier barré (ti-folder-off) ─────────────────────────

function IconFolderOff({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Coin bas-gauche du dossier */}
      <path d="M5 19H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h3l2 2h3" />
      {/* Corps du dossier (côté droit + bas) */}
      <path d="M20 19h1a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3" />
      {/* Trait de fermeture (slash) */}
      <line x1="3" y1="3" x2="21" y2="21" />
    </svg>
  );
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface EmptyStateProps {
  /** Titre affiché sous l'icône */
  title: string;
  /** Description / explication, quelques mots */
  description: string;
  /** Callback du bouton d'action optionnel */
  action?: () => void;
  /** Libellé du bouton d'action (obligatoire si `action` est fourni) */
  actionLabel?: string;
  /**
   * Icône personnalisée — nœud React.
   * Si omis, affiche IconFolderOff.
   */
  icon?: React.ReactNode;
}

// ─── Composant ────────────────────────────────────────────────────────────────

export default function EmptyState({
  title,
  description,
  action,
  actionLabel,
  icon,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-20 text-center">

      {/* Icône */}
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-500">
        {icon ?? (
          <IconFolderOff className="h-8 w-8" />
        )}
      </div>

      {/* Titre */}
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
        {title}
      </h3>

      {/* Description */}
      <p className="max-w-sm text-sm text-gray-500 dark:text-gray-400">
        {description}
      </p>

      {/* Bouton d'action optionnel */}
      {action && actionLabel && (
        <button
          type="button"
          onClick={action}
          className="mt-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 active:bg-indigo-800"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
