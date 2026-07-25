import Link from 'next/link';
import { getFeaturedProjects } from '@/lib/api';
import ProjectCard, { ProjectCardSkeleton } from '@/components/project/ProjectCard';
import type { ProjectPreview } from '@/types/project';

// ─── En-tête de section ───────────────────────────────────────────────────────

function SectionHeader() {
  return (
    <div className="mb-12 text-center">
      <span className="mb-3 inline-block rounded-full border border-indigo-200 bg-indigo-50 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-400">
        Projets sélectionnés
      </span>
      <h2 className="text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-4xl">
        Ce que j&apos;ai construit
      </h2>
      <p className="mx-auto mt-4 max-w-2xl text-lg text-gray-500 dark:text-gray-400">
        Des projets full-stack en production — du back-end FastAPI avec
        recherche vectorielle jusqu&apos;aux interfaces Next.js soignées.
      </p>
    </div>
  );
}

// ─── Grille de squelettes ─────────────────────────────────────────────────────

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      <ProjectCardSkeleton />
      <ProjectCardSkeleton />
      {/* 3ᵉ squelette caché sur mobile/tablette pour la symétrie */}
      <div className="hidden lg:block">
        <ProjectCardSkeleton />
      </div>
    </div>
  );
}

// ─── Grille de projets ────────────────────────────────────────────────────────

function ProjectGrid({ projects }: { projects: ProjectPreview[] }) {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {projects.map((project) => (
        <ProjectCard key={project.slug} project={project} />
      ))}

      {/* Complète la grille avec des placeholders si moins de 3 résultats */}
      {projects.length < 3 &&
        Array.from({ length: 3 - projects.length }).map((_, i) => (
          <div
            key={`placeholder-${i}`}
            className={`hidden ${projects.length === 1 ? 'lg:block' : 'lg:block'}`}
          />
        ))}
    </div>
  );
}

// ─── Pied de section ─────────────────────────────────────────────────────────

function SectionFooter() {
  return (
    <div className="mt-12 text-center">
      <Link
        href="/projects"
        className="group inline-flex items-center gap-2.5 rounded-xl border border-gray-300 bg-white px-6 py-3 text-sm font-semibold text-gray-700 shadow-sm transition-all hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:border-indigo-700"
      >
        Tous les projets
        <svg
          viewBox="0 0 20 20"
          fill="currentColor"
          className="h-4 w-4 transition-transform group-hover:translate-x-1"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M3 10a.75.75 0 0 1 .75-.75h10.638L10.23 5.29a.75.75 0 1 1 1.04-1.08l5.5 5.25a.75.75 0 0 1 0 1.08l-5.5 5.25a.75.75 0 1 1-1.04-1.08l4.158-3.96H3.75A.75.75 0 0 1 3 10Z"
            clipRule="evenodd"
          />
        </svg>
      </Link>
    </div>
  );
}

// ─── Composant principal (Server Component) ────────────────────────────────────

/**
 * Section "projets mis en avant" de la page d'accueil.
 *
 * - Fetch via `getFeaturedProjects()` avec cache tag `projects-list`
 *   (invalidable côté serveur via `revalidateTag('projects-list')`)
 * - Fallback skeleton si le fetch échoue (API indisponible au build)
 *
 * Utilisation avec Suspense (optionnel pour le loading state) :
 * ```tsx
 * <Suspense fallback={<FeaturedProjectsSkeleton />}>
 *   <FeaturedProjects />
 * </Suspense>
 * ```
 */
export default async function FeaturedProjects() {
  let projects: ProjectPreview[] = [];
  let failed = false;

  try {
    projects = await getFeaturedProjects(3);
  } catch {
    failed = true;
  }

  return (
    <section
      aria-labelledby="featured-projects-heading"
      className="mx-auto max-w-screen-xl px-4 py-24 sm:px-6 lg:px-8"
    >
      <SectionHeader />

      {failed ? (
        <SkeletonGrid />
      ) : (
        <ProjectGrid projects={projects} />
      )}

      <SectionFooter />
    </section>
  );
}

// ─── Export du squelette de section (pour Suspense) ───────────────────────────

/**
 * Squelette complet de la section — à utiliser comme fallback Suspense.
 *
 * ```tsx
 * <Suspense fallback={<FeaturedProjectsSkeleton />}>
 *   <FeaturedProjects />
 * </Suspense>
 * ```
 */
export function FeaturedProjectsSkeleton() {
  return (
    <section
      className="mx-auto max-w-screen-xl px-4 py-24 sm:px-6 lg:px-8"
      aria-busy="true"
      aria-label="Chargement des projets…"
    >
      <SectionHeader />
      <SkeletonGrid />
      {/* Pas de footer pendant le chargement */}
    </section>
  );
}
