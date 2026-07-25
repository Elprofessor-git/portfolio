/**
 * ProjectListRow — vue alternative en liste, une ligne par projet.
 * Rendu par ProjectGrid quand view === 'list'.
 *
 * Adaptatif :
 *   mobile  : thumbnail + titre + badge statut
 *   sm+     : + tagline + stack pills + tag pills + date
 *
 * Même pattern "stretched link" que ProjectCard :
 *   - Link absolue z-0 → rend la ligne entière cliquable
 *   - Link dans le <h3> → lien accessible (clavier / SR)
 */

import Image from 'next/image';
import Link from 'next/link';
import type { ProjectPreview, TechCategory } from '@/types/project';
import { resolveBlurDataURL } from '@/lib/image';

// ─── Constantes ───────────────────────────────────────────────────────────────

const MAX_STACK = 3;
const MAX_TAGS  = 2;

// ─── Couleurs stack ───────────────────────────────────────────────────────────

const CATEGORY_COLORS: Record<TechCategory, string> = {
  framework: 'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-800 dark:bg-violet-900/20 dark:text-violet-300',
  library:   'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-800 dark:bg-violet-900/20 dark:text-violet-300',
  language:  'border-teal-200   bg-teal-50   text-teal-700   dark:border-teal-800   dark:bg-teal-900/20   dark:text-teal-300',
  devops:    'border-teal-200   bg-teal-50   text-teal-700   dark:border-teal-800   dark:bg-teal-900/20   dark:text-teal-300',
  cloud:     'border-teal-200   bg-teal-50   text-teal-700   dark:border-teal-800   dark:bg-teal-900/20   dark:text-teal-300',
  database:  'border-amber-200  bg-amber-50  text-amber-700  dark:border-amber-800  dark:bg-amber-900/20  dark:text-amber-300',
  tool:      'border-gray-200   bg-gray-50   text-gray-600   dark:border-gray-700   dark:bg-gray-800      dark:text-gray-400',
  other:     'border-gray-200   bg-gray-50   text-gray-600   dark:border-gray-700   dark:bg-gray-800      dark:text-gray-400',
  // Aliases backend FastAPI
  backend:   'border-teal-200   bg-teal-50   text-teal-700   dark:border-teal-800   dark:bg-teal-900/20   dark:text-teal-300',
  frontend:  'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-800 dark:bg-violet-900/20 dark:text-violet-300',
};

// ─── Badge statut ─────────────────────────────────────────────────────────────
// Couleurs opaques (fond blanc/gris, pas sur image).

interface StatusCfg { label: string; dot: string; badge: string }

const STATUS_CONFIG: Record<string, StatusCfg> = {
  completed:   { label: 'Live',      dot: 'bg-green-500',  badge: 'border-green-200  bg-green-50  text-green-700  dark:border-green-800  dark:bg-green-900/30  dark:text-green-400'  },
  in_progress: { label: 'WIP',       dot: 'bg-orange-400', badge: 'border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-800 dark:bg-orange-900/30 dark:text-orange-400' },
  archived:    { label: 'Archivé',   dot: 'bg-gray-400',   badge: 'border-gray-200   bg-gray-100  text-gray-500   dark:border-gray-700   dark:bg-gray-800       dark:text-gray-400'   },
  draft:       { label: 'Brouillon', dot: 'bg-gray-300',   badge: 'border-gray-200   bg-gray-50   text-gray-400   dark:border-gray-800   dark:bg-gray-900       dark:text-gray-500'   },
  live:        { label: 'Live',      dot: 'bg-green-500',  badge: 'border-green-200  bg-green-50  text-green-700  dark:border-green-800  dark:bg-green-900/30  dark:text-green-400'  },
  wip:         { label: 'WIP',       dot: 'bg-orange-400', badge: 'border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-800 dark:bg-orange-900/30 dark:text-orange-400' },
};
const STATUS_FALLBACK: StatusCfg = {
  label: 'Publié',
  dot:   'bg-gray-400',
  badge: 'border-gray-200 bg-gray-100 text-gray-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400',
};

function StatusBadge({ status }: { status: string }) {
  const { label, dot, badge } = STATUS_CONFIG[status] ?? STATUS_FALLBACK;
  return (
    <span
      className={`
        inline-flex shrink-0 items-center gap-1 rounded-full border
        px-2 py-0.5 text-[10px] font-semibold
        ${badge}
      `}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden="true" />
      {label}
    </span>
  );
}

// ─── Formatage de date ────────────────────────────────────────────────────────

function formatDate(iso?: string | null): string | null {
  if (!iso) return null;
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      year:  'numeric',
    }).format(new Date(iso));
  } catch {
    return null;
  }
}

// ─── Squelette de ligne ───────────────────────────────────────────────────────

export function ProjectListRowSkeleton({
  delay = 'none',
}: {
  delay?: 'none' | 'short' | 'medium';
}) {
  const d = {
    none:   '',
    short:  '[animation-delay:150ms]',
    medium: '[animation-delay:300ms]',
  }[delay];

  return (
    <div
      className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900 sm:gap-4"
      aria-hidden="true"
    >
      {/* Thumbnail */}
      <div className={`h-[60px] w-20 shrink-0 animate-pulse rounded-lg bg-gray-200 dark:bg-gray-800 ${d}`} />

      {/* Titre / tagline */}
      <div className="min-w-0 flex-1 space-y-2">
        <div className={`h-4 w-3/5 animate-pulse rounded-md bg-gray-200 dark:bg-gray-700 ${d}`} />
        <div className={`h-3 w-2/5 animate-pulse rounded-md bg-gray-100 dark:bg-gray-800 ${d}`} />
      </div>

      {/* Pills — sm+ */}
      <div className="hidden shrink-0 items-center gap-2 sm:flex">
        {[48, 40, 36].map((w) => (
          <div
            key={w}
            style={{ width: `${w}px` }}
            className={`h-5 animate-pulse rounded-full bg-gray-100 dark:bg-gray-800 ${d}`}
          />
        ))}
      </div>

      {/* Badge + date */}
      <div className="flex shrink-0 items-center gap-3">
        <div className={`h-5 w-12 animate-pulse rounded-full bg-gray-100 dark:bg-gray-800 ${d}`} />
        <div className={`hidden h-4 w-16 animate-pulse rounded-md bg-gray-100 sm:block dark:bg-gray-800 ${d}`} />
      </div>
    </div>
  );
}

// ─── Composant principal ──────────────────────────────────────────────────────

export interface ProjectListRowProps {
  project: ProjectPreview;
}

export default function ProjectListRow({ project }: ProjectListRowProps) {
  const {
    slug,
    title,
    tagline,
    tags,
    stack,
    status,
    coverImage,
    startedAt,
    completedAt,
  } = project;

  const visibleStack     = stack.slice(0, MAX_STACK);
  const hiddenStackCount = stack.length - MAX_STACK;
  const visibleTags      = tags.slice(0, MAX_TAGS);
  const hiddenTagCount   = tags.length - MAX_TAGS;

  const dateIso  = startedAt ?? completedAt;
  const dateText = formatDate(dateIso);
  const href     = `/projects/${slug}`;

  return (
    <article
      className="
        group relative flex items-center gap-3 sm:gap-4
        rounded-xl border border-gray-200 bg-white p-3 shadow-sm
        transition-all duration-200
        hover:-translate-y-px hover:border-indigo-200 hover:shadow-md
        dark:border-gray-800 dark:bg-gray-900
        dark:hover:border-indigo-800 dark:hover:shadow-gray-950/40
      "
    >
      {/* ── Stretched link ──────────────────────────────────────────────── */}
      <Link
        href={href}
        className="absolute inset-0 z-0"
        tabIndex={-1}
        aria-hidden="true"
      />

      {/* ── Thumbnail 80 × 60 ───────────────────────────────────────────── */}
      <div className="relative h-[60px] w-20 shrink-0 overflow-hidden rounded-lg bg-gray-100 dark:bg-gray-800">
        {coverImage ? (
          <Image
            src={coverImage.src}
            alt={coverImage.alt}
            fill
            sizes="80px"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            placeholder="blur"
            blurDataURL={resolveBlurDataURL(
              coverImage.blurDataURL,
              coverImage.width,
              coverImage.height,
            )}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-indigo-50 to-violet-100 dark:from-indigo-950/40 dark:to-violet-950/40">
            <span className="select-none font-mono text-xl font-black text-indigo-200 dark:text-indigo-800">
              {title.charAt(0).toUpperCase()}
            </span>
          </div>
        )}
      </div>

      {/* ── Titre + Tagline ─────────────────────────────────────────────── */}
      <div className="min-w-0 flex-1">
        <h3 className="line-clamp-1 text-sm font-medium text-gray-900 dark:text-white">
          <Link
            href={href}
            className="
              relative z-10 rounded-sm
              transition-colors hover:text-indigo-600
              focus-visible:outline-none focus-visible:ring-2
              focus-visible:ring-indigo-500 focus-visible:ring-offset-1
              dark:hover:text-indigo-400
            "
          >
            {title}
          </Link>
        </h3>
        {tagline && (
          <p className="mt-0.5 line-clamp-1 text-xs text-gray-500 dark:text-gray-400">
            {tagline}
          </p>
        )}
      </div>

      {/* ── Stack + Tags — masqués sur mobile ───────────────────────────── */}
      {(stack.length > 0 || tags.length > 0) && (
        <div className="hidden shrink-0 items-center gap-1.5 sm:flex">
          {/* Stack pills */}
          {visibleStack.map((tech) => (
            <span
              key={tech.name}
              className={`
                rounded-full border px-2 py-0.5
                text-[10px] font-medium
                ${CATEGORY_COLORS[tech.category]}
              `}
            >
              {tech.name}
            </span>
          ))}
          {hiddenStackCount > 0 && (
            <span className="rounded-full border border-gray-200 bg-gray-50 px-2 py-0.5 text-[10px] font-medium text-gray-400 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-500">
              +{hiddenStackCount}
            </span>
          )}

          {/* Séparateur visuel entre stack et tags */}
          {stack.length > 0 && tags.length > 0 && (
            <span className="mx-0.5 h-3 w-px bg-gray-200 dark:bg-gray-700" aria-hidden="true" />
          )}

          {/* Tag pills */}
          {visibleTags.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] text-gray-600 dark:bg-gray-800 dark:text-gray-400"
            >
              #{tag}
            </span>
          ))}
          {hiddenTagCount > 0 && (
            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-400 dark:bg-gray-800 dark:text-gray-500">
              +{hiddenTagCount}
            </span>
          )}
        </div>
      )}

      {/* ── Statut + Date ────────────────────────────────────────────────── */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <StatusBadge status={status} />
        {dateText && dateIso && (
          <time
            dateTime={dateIso}
            className="hidden text-xs tabular-nums text-gray-400 sm:block dark:text-gray-500"
          >
            {dateText}
          </time>
        )}
      </div>
    </article>
  );
}
