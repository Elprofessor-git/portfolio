import { getSkills } from '@/lib/api';
import type { Skill, SkillCategory, SkillLevel } from '@/types/skill';

// ─── Configuration des catégories ────────────────────────────────────────────

interface CategoryConfig {
  label: string;
  description: string;
  /** Couleur de l'icône et du trait de l'en-tête */
  accent: string;
  /** Fond teinté de l'en-tête */
  headerBg: string;
  /** Couleur de remplissage des carrés de niveau */
  barFilled: string;
  /** SVG icon — style Tabler (stroke-based, 24×24, stroke-width=2) */
  icon: React.ReactNode;
}

const ICON_PROPS = {
  xmlns:          'http://www.w3.org/2000/svg',
  width:          '22',
  height:         '22',
  viewBox:        '0 0 24 24',
  fill:           'none',
  stroke:         'currentColor',
  strokeWidth:    '2',
  strokeLinecap:  'round' as const,
  strokeLinejoin: 'round' as const,
};

/* ── Icônes SVG style Tabler ──────────────────────────────────────────────── */

// ti-code (frontend)
const IconCode = () => (
  <svg {...ICON_PROPS} aria-hidden="true">
    <path d="M7 8L3 12L7 16" />
    <path d="M17 8L21 12L17 16" />
    <line x1="14" y1="4" x2="10" y2="20" />
  </svg>
);

// ti-server (backend)
const IconServer = () => (
  <svg {...ICON_PROPS} aria-hidden="true">
    <rect x="3" y="4" width="18" height="5" rx="1" />
    <rect x="3" y="13" width="18" height="5" rx="1" />
    <line x1="7" y1="6.5" x2="7.01" y2="6.5" strokeWidth="3" strokeLinecap="round" />
    <line x1="7" y1="15.5" x2="7.01" y2="15.5" strokeWidth="3" strokeLinecap="round" />
    <line x1="11" y1="6.5" x2="16" y2="6.5" />
    <line x1="11" y1="15.5" x2="16" y2="15.5" />
  </svg>
);

// ti-database (database)
const IconDatabase = () => (
  <svg {...ICON_PROPS} aria-hidden="true">
    <ellipse cx="12" cy="6" rx="8" ry="3" />
    <path d="M4 6v6c0 1.66 3.58 3 8 3s8-1.34 8-3V6" />
    <path d="M4 12v6c0 1.66 3.58 3 8 3s8-1.34 8-3v-6" />
  </svg>
);

// ti-brand-docker (devops) — conteneurs empilés
const IconDocker = () => (
  <svg {...ICON_PROPS} aria-hidden="true">
    <path d="M22 12.5A4.5 4.5 0 0 1 17 17H7a5 5 0 0 1 0-10h.5A5.5 5.5 0 0 1 17 5.5" />
    <path d="M6 12h2v2H6zM9 12h2v2H9zM12 12h2v2h-2zM9  9h2v2H9zM12  9h2v2h-2zM12  6h2v2h-2z" />
  </svg>
);

/* ── Config par catégorie ─────────────────────────────────────────────────── */

const CATEGORIES: Record<SkillCategory, CategoryConfig> = {
  frontend: {
    label:       'Frontend',
    description: 'Interfaces & expérience utilisateur',
    accent:      'text-violet-600 dark:text-violet-400',
    headerBg:    'bg-violet-50 dark:bg-violet-950/30',
    barFilled:   'bg-violet-500 dark:bg-violet-400',
    icon:        <IconCode />,
  },
  backend: {
    label:       'Backend',
    description: 'API, services & logique métier',
    accent:      'text-teal-600 dark:text-teal-400',
    headerBg:    'bg-teal-50 dark:bg-teal-950/30',
    barFilled:   'bg-teal-500 dark:bg-teal-400',
    icon:        <IconServer />,
  },
  database: {
    label:       'Base de données',
    description: 'Stockage, requêtes & vecteurs',
    accent:      'text-amber-600 dark:text-amber-400',
    headerBg:    'bg-amber-50 dark:bg-amber-950/30',
    barFilled:   'bg-amber-500 dark:bg-amber-400',
    icon:        <IconDatabase />,
  },
  devops: {
    label:       'DevOps & Cloud',
    description: 'Déploiement, conteneurs & CI/CD',
    accent:      'text-sky-600 dark:text-sky-400',
    headerBg:    'bg-sky-50 dark:bg-sky-950/30',
    barFilled:   'bg-sky-500 dark:bg-sky-400',
    icon:        <IconDocker />,
  },
};

/** Ordre d'affichage des colonnes */
const CATEGORY_ORDER: SkillCategory[] = ['frontend', 'backend', 'database', 'devops'];

/** Labels accessibles pour chaque niveau */
const LEVEL_LABELS: Record<SkillLevel, string> = {
  1: 'Notions',
  2: 'Débutant',
  3: 'Intermédiaire',
  4: 'Avancé',
  5: 'Expert',
};

// ─── Barre de niveau ─────────────────────────────────────────────────────────

interface SkillLevelBarProps {
  level: SkillLevel;
  filledClass: string;
  skillName: string;
}

function SkillLevelBar({ level, filledClass, skillName }: SkillLevelBarProps) {
  return (
    <div
      className="flex items-center gap-[3px]"
      role="img"
      aria-label={`${skillName} : ${LEVEL_LABELS[level]}`}
    >
      {Array.from({ length: 5 }, (_, i) => (
        <span
          key={i}
          className={`h-[9px] w-[9px] rounded-[2px] transition-colors ${
            i < level
              ? filledClass
              : 'bg-gray-200 dark:bg-gray-700'
          }`}
        />
      ))}
    </div>
  );
}

// ─── Ligne d'une compétence ───────────────────────────────────────────────────

interface SkillRowProps {
  skill: Skill;
  filledClass: string;
}

function SkillRow({ skill, filledClass }: SkillRowProps) {
  return (
    <li className="flex items-center justify-between gap-3 py-2">
      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
        {skill.name}
      </span>
      <SkillLevelBar
        level={skill.level}
        filledClass={filledClass}
        skillName={skill.name}
      />
    </li>
  );
}

// ─── Carte de catégorie ───────────────────────────────────────────────────────

interface CategoryCardProps {
  category: SkillCategory;
  skills: Skill[];
}

function CategoryCard({ category, skills }: CategoryCardProps) {
  const cfg = CATEGORIES[category];

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">

      {/* ── En-tête ──────────────────────────────────────────────────── */}
      <div className={`flex items-start gap-3 px-5 py-4 ${cfg.headerBg}`}>
        <span className={`mt-0.5 shrink-0 ${cfg.accent}`}>
          {cfg.icon}
        </span>
        <div className="min-w-0">
          <h3 className={`text-sm font-bold uppercase tracking-wide ${cfg.accent}`}>
            {cfg.label}
          </h3>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
            {cfg.description}
          </p>
        </div>
      </div>

      {/* ── Séparateur ───────────────────────────────────────────────── */}
      <div className="h-px bg-gray-100 dark:bg-gray-800" />

      {/* ── Liste des skills ─────────────────────────────────────────── */}
      <div className="flex-1 px-5 py-2">
        {skills.length === 0 ? (
          <p className="py-4 text-center text-sm text-gray-400">
            Aucune compétence enregistrée.
          </p>
        ) : (
          <ul role="list" className="divide-y divide-gray-100 dark:divide-gray-800">
            {skills.map((skill) => (
              <SkillRow
                key={skill.name}
                skill={skill}
                filledClass={cfg.barFilled}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

// ─── Squelette de carte ───────────────────────────────────────────────────────

function CategoryCardSkeleton() {
  return (
    <div
      className="flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
      aria-hidden="true"
    >
      {/* Header */}
      <div className="flex items-start gap-3 px-5 py-4 bg-gray-50 dark:bg-gray-800/50">
        <div className="mt-0.5 h-[22px] w-[22px] shrink-0 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
        <div className="flex-1 space-y-1.5">
          <div className="h-3.5 w-24 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
          <div className="h-3 w-36 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
        </div>
      </div>
      <div className="h-px bg-gray-100 dark:bg-gray-800" />

      {/* Skill rows */}
      <div className="flex-1 divide-y divide-gray-100 px-5 py-2 dark:divide-gray-800">
        {[70, 55, 80, 60, 75].map((w, i) => (
          <div key={i} className="flex items-center justify-between gap-3 py-2">
            <div
              className="h-4 animate-pulse rounded bg-gray-100 dark:bg-gray-800"
              style={{ width: `${w}%` }}
            />
            <div className="flex items-center gap-[3px]">
              {Array.from({ length: 5 }).map((_, j) => (
                <div
                  key={j}
                  className="h-[9px] w-[9px] animate-pulse rounded-[2px] bg-gray-200 dark:bg-gray-700"
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Squelette de section complète (pour Suspense) ───────────────────────────

/**
 * À utiliser comme `fallback` du `<Suspense>` parent dans page.tsx :
 * ```tsx
 * <Suspense fallback={<SkillsSectionSkeleton />}>
 *   <SkillsSection />
 * </Suspense>
 * ```
 */
export function SkillsSectionSkeleton() {
  return (
    <section
      className="bg-gray-50 dark:bg-gray-950/50"
      aria-busy="true"
      aria-label="Chargement de la stack technique…"
    >
      <div className="mx-auto max-w-screen-xl px-4 py-24 sm:px-6 lg:px-8">
        {/* En-tête */}
        <div className="mb-12 flex flex-col items-center gap-4">
          <div className="h-6 w-28 animate-pulse rounded-full bg-gray-200 dark:bg-gray-800" />
          <div className="h-9 w-56 animate-pulse rounded-lg bg-gray-200 dark:bg-gray-700" />
          <div className="h-5 w-96 max-w-full animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
        </div>
        {/* Grille */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <CategoryCardSkeleton />
          <CategoryCardSkeleton />
          <CategoryCardSkeleton />
          <CategoryCardSkeleton />
        </div>
      </div>
    </section>
  );
}

// ─── Utilitaire de groupement ─────────────────────────────────────────────────

function groupByCategory(skills: Skill[]): Record<SkillCategory, Skill[]> {
  const groups: Record<SkillCategory, Skill[]> = {
    frontend: [],
    backend:  [],
    database: [],
    devops:   [],
  };
  for (const skill of skills) {
    if (skill.category in groups) {
      groups[skill.category].push(skill);
    }
  }
  return groups;
}

// ─── Section principale (Server Component) ────────────────────────────────────

export default async function SkillsSection() {
  let groups: Record<SkillCategory, Skill[]> | null = null;

  try {
    const skills = await getSkills();
    groups = groupByCategory(skills);
  } catch {
    // API indisponible → affichage squelettes
  }

  return (
    <section
      aria-labelledby="skills-heading"
      className="bg-gray-50 dark:bg-gray-950/50"
    >
      <div className="mx-auto max-w-screen-xl px-4 py-24 sm:px-6 lg:px-8">

        {/* ── En-tête de section ──────────────────────────────────────── */}
        <div className="mb-12 text-center">
          <span className="mb-3 inline-block rounded-full border border-gray-300 bg-white px-4 py-1 text-xs font-semibold uppercase tracking-widest text-gray-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400">
            Compétences
          </span>
          <h2
            id="skills-heading"
            className="text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-4xl"
          >
            Stack technique
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-gray-500 dark:text-gray-400">
            Les outils et technologies que j&apos;utilise au quotidien pour concevoir
            des applications modernes, du front au déploiement.
          </p>
        </div>

        {/* ── Grille 4 colonnes ───────────────────────────────────────── */}
        {groups === null ? (
          /* Fallback squelettes si API indisponible */
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <CategoryCardSkeleton />
            <CategoryCardSkeleton />
            <CategoryCardSkeleton />
            <CategoryCardSkeleton />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {CATEGORY_ORDER.map((cat) => (
              <CategoryCard
                key={cat}
                category={cat}
                skills={groups![cat]}
              />
            ))}
          </div>
        )}

        {/* ── Légende des niveaux ─────────────────────────────────────── */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
          <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">
            Niveau :
          </span>
          {(Object.entries(LEVEL_LABELS) as [string, string][]).map(([lvl, label]) => (
            <span key={lvl} className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
              <span className="flex gap-[3px]">
                {Array.from({ length: 5 }, (_, i) => (
                  <span
                    key={i}
                    className={`h-[7px] w-[7px] rounded-[2px] ${
                      i < Number(lvl)
                        ? 'bg-gray-400 dark:bg-gray-500'
                        : 'bg-gray-200 dark:bg-gray-700'
                    }`}
                  />
                ))}
              </span>
              {label}
            </span>
          ))}
        </div>

      </div>
    </section>
  );
}
