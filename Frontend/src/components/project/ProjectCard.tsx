'use client';

/**
 * ProjectCard — version riche pour les pages de listing.
 *
 * Pattern « stretched link » :
 *   Un <Link> invisible (absolute inset-0 z-0) rend toute la carte cliquable.
 *   Le <Link> dans le <h3> est le lien "réel" pour l'accessibilité (tab, SR).
 *   Les boutons GitHub / Demo sont à z-10 + stopPropagation pour rester
 *   indépendants de la navigation de la carte.
 */

import Image from 'next/image';
import Link from 'next/link';
import type { ProjectPreview, TechCategory } from '@/types/project';
import { resolveBlurDataURL } from '@/lib/image';

// ─── Constantes ────────────────────────────────────────────────────────────────

const MAX_TAGS  = 3;
const MAX_STACK = 3;

// ─── Couleurs par catégorie de stack ─────────────────────────────────────────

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

// ─── Badge de statut ──────────────────────────────────────────────────────────
//
// Les couleurs sont semi-transparentes + backdrop-blur : le badge se pose sur
// l'image sans être opaque.

interface StatusConfig { label: string; dot: string; badge: string }

const STATUS_CONFIG: Record<string, StatusConfig> = {
  completed:   {
    label: 'Live',
    dot:   'bg-green-400',
    badge: 'border-green-300/40  bg-green-500/25  text-green-50  dark:border-green-400/30  dark:bg-green-500/20',
  },
  in_progress: {
    label: 'WIP',
    dot:   'bg-orange-400',
    badge: 'border-orange-300/40 bg-orange-500/25 text-orange-50 dark:border-orange-400/30 dark:bg-orange-500/20',
  },
  archived:    {
    label: 'Archivé',
    dot:   'bg-gray-400',
    badge: 'border-gray-300/40   bg-gray-500/25   text-gray-100  dark:border-gray-400/30   dark:bg-gray-500/20',
  },
  draft:       {
    label: 'Brouillon',
    dot:   'bg-gray-300',
    badge: 'border-gray-300/40   bg-gray-500/25   text-gray-200  dark:border-gray-400/30   dark:bg-gray-500/20',
  },
  // Alias backend
  live:        {
    label: 'Live',
    dot:   'bg-green-400',
    badge: 'border-green-300/40  bg-green-500/25  text-green-50  dark:border-green-400/30  dark:bg-green-500/20',
  },
  wip:         {
    label: 'WIP',
    dot:   'bg-orange-400',
    badge: 'border-orange-300/40 bg-orange-500/25 text-orange-50 dark:border-orange-400/30 dark:bg-orange-500/20',
  },
};

const STATUS_FALLBACK: StatusConfig = {
  label: 'Publié',
  dot:   'bg-gray-400',
  badge: 'border-gray-300/40 bg-gray-500/25 text-gray-100 dark:border-gray-400/30 dark:bg-gray-500/20',
};

function StatusBadge({ status }: { status: string }) {
  const { label, dot, badge } = STATUS_CONFIG[status] ?? STATUS_FALLBACK;
  return (
    <span
      className={`
        inline-flex items-center gap-1.5 rounded-full border
        px-2.5 py-0.5 text-xs font-semibold
        backdrop-blur-sm
        ${badge}
      `}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden="true" />
      {label}
    </span>
  );
}

// ─── Formatage de la date ─────────────────────────────────────────────────────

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

// ─── Icônes SVG inline ────────────────────────────────────────────────────────

function IconGitHub({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
    </svg>
  );
}

function IconExternalLink({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  );
}

// ─── Squelette de chargement ──────────────────────────────────────────────────

interface ProjectCardSkeletonProps {
  delay?: 'none' | 'short' | 'medium';
}

export function ProjectCardSkeleton({ delay = 'none' }: ProjectCardSkeletonProps) {
  const d = { none: '', short: '[animation-delay:150ms]', medium: '[animation-delay:300ms]' }[delay];
  return (
    <div
      className="flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
      aria-hidden="true"
    >
      {/* Image */}
      <div className={`aspect-video w-full animate-pulse bg-gray-200 dark:bg-gray-800 ${d}`} />

      <div className="flex flex-1 flex-col gap-3 p-5">
        {/* Titre */}
        <div className={`h-5 w-3/4 animate-pulse rounded-md bg-gray-200 dark:bg-gray-700 ${d}`} />
        <div className={`h-5 w-1/2 animate-pulse rounded-md bg-gray-200 dark:bg-gray-700 ${d}`} />
        {/* Tagline */}
        <div className={`h-4 w-full animate-pulse rounded-md bg-gray-100 dark:bg-gray-800 ${d}`} />
        <div className={`h-4 w-4/5 animate-pulse rounded-md bg-gray-100 dark:bg-gray-800 ${d}`} />
        {/* Tags */}
        <div className="flex gap-2">
          {[40, 52, 36].map((w) => (
            <div
              key={w}
              style={{ width: `${w}px` }}
              className={`h-5 animate-pulse rounded-full bg-gray-100 dark:bg-gray-800 ${d}`}
            />
          ))}
        </div>
        {/* Stack */}
        <div className="flex gap-2">
          {[56, 48, 44].map((w) => (
            <div
              key={w}
              style={{ width: `${w}px` }}
              className={`h-5 animate-pulse rounded-full bg-gray-100 dark:bg-gray-800 ${d}`}
            />
          ))}
        </div>
        {/* Footer */}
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

// ─── Carte projet ─────────────────────────────────────────────────────────────

interface ProjectCardProps {
  project: ProjectPreview;
  /**
   * Passer `true` pour les 3 premières cartes du listing :
   * next/image les charge en priorité (améliore le LCP).
   */
  priorityImage?: boolean;
}

export default function ProjectCard({
  project,
  priorityImage = false,
}: ProjectCardProps) {
  const {
    slug,
    title,
    tagline,
    tags,
    stack,
    status,
    coverImage,
    github_url,
    demo_url,
    startedAt,
    completedAt,
  } = project;

  const visibleTags      = tags.slice(0, MAX_TAGS);
  const hiddenTagCount   = tags.length - MAX_TAGS;
  const visibleStack     = stack.slice(0, MAX_STACK);
  const hiddenStackCount = stack.length - MAX_STACK;

  const dateIso  = startedAt ?? completedAt;
  const dateText = formatDate(dateIso);
  const href     = `/projects/${slug}`;

  return (
    <article
      className="
        group relative flex flex-col overflow-hidden rounded-2xl
        border border-gray-200 bg-white shadow-sm
        transition-all duration-300
        hover:-translate-y-1 hover:shadow-xl hover:shadow-gray-200/60
        dark:border-gray-800 dark:bg-gray-900
        dark:hover:shadow-gray-950/60
      "
    >
      {/* ── Stretched link — rend la carte entière cliquable ──────────────── */}
      {/* aria-hidden + tabIndex=-1 : le lien accessible "réel" est dans le <h3> */}
      <Link
        href={href}
        className="absolute inset-0 z-0"
        tabIndex={-1}
        aria-hidden="true"
      />

      {/* ── Image de couverture ────────────────────────────────────────────── */}
      <div className="relative aspect-video w-full overflow-hidden bg-gray-100 dark:bg-gray-800">
        {coverImage ? (
          <Image
            src={coverImage.src}
            alt={coverImage.alt}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            priority={priorityImage}
            placeholder="blur"
            blurDataURL={resolveBlurDataURL(
              coverImage.blurDataURL,
              coverImage.width,
              coverImage.height,
            )}
          />
        ) : (
          /* Placeholder lettre quand pas d'image */
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-indigo-50 to-violet-100 dark:from-indigo-950/40 dark:to-violet-950/40">
            <span className="select-none font-mono text-5xl font-black text-indigo-200 dark:text-indigo-800">
              {title.charAt(0).toUpperCase()}
            </span>
          </div>
        )}

        {/* Gradient overlay — lissage bas de l'image */}
        <div
          className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent"
          aria-hidden="true"
        />

        {/* Badge statut — haut droite, sur l'image */}
        <div className="absolute right-3 top-3 z-10">
          <StatusBadge status={status} />
        </div>
      </div>

      {/* ── Contenu ────────────────────────────────────────────────────────── */}
      <div className="flex flex-1 flex-col gap-3 p-5">

        {/* Titre — contient le lien "réel" accessible (SR + clavier) */}
        <h3 className="line-clamp-2 text-base font-medium leading-snug text-gray-900 dark:text-white">
          <Link
            href={href}
            className="
              relative z-10
              transition-colors hover:text-indigo-600
              focus-visible:outline-none focus-visible:ring-2
              focus-visible:ring-indigo-500 focus-visible:ring-offset-1 rounded-sm
              dark:hover:text-indigo-400
            "
          >
            {title}
          </Link>
        </h3>

        {/* Tagline */}
        {tagline && (
          <p className="line-clamp-2 text-sm leading-relaxed text-gray-500 dark:text-gray-400">
            {tagline}
          </p>
        )}

        {/* Tags */}
        {tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {visibleTags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs text-gray-600 dark:bg-gray-800 dark:text-gray-400"
              >
                #{tag}
              </span>
            ))}
            {hiddenTagCount > 0 && (
              <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-400 dark:bg-gray-800 dark:text-gray-500">
                +{hiddenTagCount}
              </span>
            )}
          </div>
        )}

        {/* Stack technique */}
        {stack.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {visibleStack.map((tech) => (
              <span
                key={tech.name}
                className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${CATEGORY_COLORS[tech.category]}`}
              >
                {tech.name}
              </span>
            ))}
            {hiddenStackCount > 0 && (
              <span className="rounded-full border border-gray-200 bg-gray-50 px-2.5 py-0.5 text-xs font-medium text-gray-400 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-500">
                +{hiddenStackCount}
              </span>
            )}
          </div>
        )}

        {/* ── Footer : date · liens GitHub / Demo ──────────────────────────── */}
        <footer className="mt-auto flex items-center justify-between border-t border-gray-100 pt-3 dark:border-gray-800">

          {/* Date de création */}
          {dateText && dateIso ? (
            <time
              dateTime={dateIso}
              className="text-xs tabular-nums text-gray-400 dark:text-gray-500"
            >
              {dateText}
            </time>
          ) : (
            /* Spacer pour maintenir justify-between si pas de date */
            <span aria-hidden="true" />
          )}

          {/* Icônes GitHub / Demo — au-dessus du stretched link (z-10) */}
          {(github_url || demo_url) && (
            <div className="relative z-10 flex items-center gap-1">
              {github_url && (
                <a
                  href={github_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Code source de ${title} (GitHub)`}
                  onClick={(e) => e.stopPropagation()}
                  className="
                    flex h-8 w-8 items-center justify-center rounded-lg
                    text-gray-400 transition-colors
                    hover:bg-gray-100 hover:text-gray-800
                    dark:hover:bg-gray-800 dark:hover:text-gray-100
                  "
                >
                  <IconGitHub className="h-4 w-4" />
                </a>
              )}
              {demo_url && (
                <a
                  href={demo_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Voir la démo de ${title}`}
                  onClick={(e) => e.stopPropagation()}
                  className="
                    flex h-8 w-8 items-center justify-center rounded-lg
                    text-gray-400 transition-colors
                    hover:bg-indigo-50 hover:text-indigo-600
                    dark:hover:bg-indigo-900/20 dark:hover:text-indigo-400
                  "
                >
                  <IconExternalLink className="h-4 w-4" />
                </a>
              )}
            </div>
          )}
        </footer>
      </div>
    </article>
  );
}
