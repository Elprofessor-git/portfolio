import Image from 'next/image';
import Link from 'next/link';
import { IconBrandGithub, IconHome } from '@tabler/icons-react';
import type { Project, TechCategory, TechStack } from '@/types/project';
import { resolveBlurDataURL } from '@/lib/image';

// ─── Types ────────────────────────────────────────────────────────────────────

interface ProjectHeaderProps {
  project: Project;
}

// ─── Statut ───────────────────────────────────────────────────────────────────

const STATUS_CONFIG = {
  completed:   { label: 'Terminé',   dot: 'bg-green-400', badge: 'border-green-200 bg-green-50 text-green-700 dark:border-green-800/50 dark:bg-green-950/30 dark:text-green-400' },
  in_progress: { label: 'En cours',  dot: 'bg-amber-400', badge: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/50 dark:bg-amber-950/30 dark:text-amber-400' },
  archived:    { label: 'Archivé',   dot: 'bg-gray-400',  badge: 'border-gray-200 bg-gray-50 text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400' },
  draft:       { label: 'Brouillon', dot: 'bg-gray-300',  badge: 'border-gray-200 bg-gray-50 text-gray-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-500' },
  live:        { label: 'Live',      dot: 'bg-green-400', badge: 'border-green-200 bg-green-50 text-green-700 dark:border-green-800/50 dark:bg-green-950/30 dark:text-green-400' },
  wip:         { label: 'En cours',  dot: 'bg-amber-400', badge: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/50 dark:bg-amber-950/30 dark:text-amber-400' },
} as const;

// ─── Stack ────────────────────────────────────────────────────────────────────

const CATEGORY_LABELS: Record<TechCategory, string> = {
  language:  'Langages',
  framework: 'Frameworks',
  library:   'Librairies',
  database:  'Bases de données',
  devops:    'DevOps',
  tool:      'Outils',
  cloud:     'Cloud',
  other:     'Autres',
  backend:   'Backend',
  frontend:  'Frontend',
};

const CATEGORY_COLORS: Record<TechCategory, string> = {
  framework: 'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-800 dark:bg-violet-900/20 dark:text-violet-300',
  library:   'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-800 dark:bg-violet-900/20 dark:text-violet-300',
  language:  'border-teal-200   bg-teal-50   text-teal-700   dark:border-teal-800   dark:bg-teal-900/20   dark:text-teal-300',
  devops:    'border-teal-200   bg-teal-50   text-teal-700   dark:border-teal-800   dark:bg-teal-900/20   dark:text-teal-300',
  cloud:     'border-teal-200   bg-teal-50   text-teal-700   dark:border-teal-800   dark:bg-teal-900/20   dark:text-teal-300',
  database:  'border-amber-200  bg-amber-50  text-amber-700  dark:border-amber-800  dark:bg-amber-900/20  dark:text-amber-300',
  tool:      'border-gray-200   bg-gray-50   text-gray-600   dark:border-gray-700   dark:bg-gray-800      dark:text-gray-400',
  other:     'border-gray-200   bg-gray-50   text-gray-600   dark:border-gray-700   dark:bg-gray-800      dark:text-gray-400',
  backend:   'border-teal-200   bg-teal-50   text-teal-700   dark:border-teal-800   dark:bg-teal-900/20   dark:text-teal-300',
  frontend:  'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-800 dark:bg-violet-900/20 dark:text-violet-300',
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso?: string | null): string | null {
  if (!iso) return null;
  try {
    return new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(
      new Date(iso),
    );
  } catch {
    return null;
  }
}

function groupStack(stack: TechStack[]): Map<TechCategory, TechStack[]> {
  return stack.reduce((map, tech) => {
    const list = map.get(tech.category) ?? [];
    list.push(tech);
    return map.set(tech.category, list);
  }, new Map<TechCategory, TechStack[]>());
}

// ─── Sous-composant : badge de statut ─────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const cfg =
    STATUS_CONFIG[status as keyof typeof STATUS_CONFIG] ?? STATUS_CONFIG.completed;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cfg.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} aria-hidden />
      {cfg.label}
    </span>
  );
}

// ─── Composant ────────────────────────────────────────────────────────────────

export default function ProjectHeader({ project }: ProjectHeaderProps) {
  const {
    title,
    tagline,
    tags,
    stack,
    status,
    images,
    github_url,
    demo_url,
    startedAt,
    completedAt,
  } = project;

  const coverImage     = images.find((img) => img.isCover) ?? images[0];
  const stackGroups    = groupStack(stack);
  const dateIso        = startedAt ?? completedAt;
  const dateText       = formatDate(dateIso);

  return (
    <header className="mb-12 space-y-7">

      {/* ── 1. Breadcrumb ─────────────────────────────────────────────────── */}
      <nav aria-label="Fil d'Ariane" className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
        <Link
          href="/"
          className="flex items-center gap-1 transition-colors hover:text-gray-900 dark:hover:text-gray-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
          aria-label="Accueil"
        >
          <IconHome size={14} aria-hidden />
        </Link>
        <span aria-hidden className="text-gray-300 dark:text-gray-600">/</span>
        <Link
          href="/projects"
          className="transition-colors hover:text-gray-900 dark:hover:text-gray-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
        >
          Projets
        </Link>
        <span aria-hidden className="text-gray-300 dark:text-gray-600">/</span>
        <span
          className="max-w-[240px] truncate text-gray-900 dark:text-gray-100"
          aria-current="page"
        >
          {title}
        </span>
      </nav>

      {/* ── 2. Statut + date ──────────────────────────────────────────────── */}
      <div className="flex items-center gap-3">
        <StatusBadge status={status} />
        {dateText && dateIso && (
          <time dateTime={dateIso} className="text-sm tabular-nums text-gray-500 dark:text-gray-400">
            {dateText}
          </time>
        )}
      </div>

      {/* ── 3. H1 ─────────────────────────────────────────────────────────── */}
      <h1 className="text-4xl font-bold leading-tight tracking-tight text-gray-900 dark:text-white">
        {title}
      </h1>

      {/* ── 4. Tagline ────────────────────────────────────────────────────── */}
      {tagline && (
        <p className="text-xl italic text-gray-500 dark:text-gray-400">
          {tagline}
        </p>
      )}

      {/* ── 5. Tags ───────────────────────────────────────────────────────── */}
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <Link
              key={tag}
              href={`/projects?tags=${encodeURIComponent(tag)}`}
              className="rounded-full bg-gray-100 px-3 py-1 text-sm text-gray-600 transition-colors hover:bg-indigo-50 hover:text-indigo-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-indigo-900/20 dark:hover:text-indigo-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              #{tag}
            </Link>
          ))}
        </div>
      )}

      {/* ── 6. Stack par catégorie ────────────────────────────────────────── */}
      {stack.length > 0 && (
        <div className="space-y-2.5">
          {Array.from(stackGroups.entries()).map(([category, techs]) => (
            <div key={category} className="flex flex-wrap items-center gap-2">
              <span className="w-32 shrink-0 text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                {CATEGORY_LABELS[category]}
              </span>
              {techs.map((tech) => (
                <span
                  key={tech.name}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-sm font-medium ${CATEGORY_COLORS[tech.category]}`}
                >
                  {tech.iconUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={tech.iconUrl}
                      alt=""
                      aria-hidden
                      className="h-3.5 w-3.5 object-contain"
                    />
                  )}
                  {tech.name}
                </span>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* ── 7. Boutons d'action ───────────────────────────────────────────── */}
      {(demo_url || github_url) && (
        <div className="flex flex-wrap gap-3">
          {demo_url && (
            <a
              href={demo_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
            >
              Voir le démo
              <span aria-hidden>→</span>
            </a>
          )}
          {github_url && (
            <a
              href={github_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition-colors hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-300 focus-visible:ring-offset-2 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              <IconBrandGithub size={18} aria-hidden />
              Code source
            </a>
          )}
        </div>
      )}

      {/* ── 8. Image de couverture ────────────────────────────────────────── */}
      {coverImage && (
        <div className="relative aspect-video w-full overflow-hidden rounded-xl shadow-lg">
          <Image
            src={coverImage.src}
            alt={coverImage.alt}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 90vw, 1200px"
            className="object-cover"
            priority
            placeholder="blur"
            blurDataURL={resolveBlurDataURL(
              coverImage.blurDataURL,
              coverImage.width,
              coverImage.height,
            )}
          />
        </div>
      )}
    </header>
  );
}
