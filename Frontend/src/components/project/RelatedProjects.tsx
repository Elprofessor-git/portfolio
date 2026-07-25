import { getRelatedProjects } from '@/lib/api';
import ProjectCard, { ProjectCardSkeleton } from './ProjectCard';

// ─── Types ────────────────────────────────────────────────────────────────────

interface RelatedProjectsProps {
  slug: string;
  tags: string[];
}

// ─── Server Component ─────────────────────────────────────────────────────────

export default async function RelatedProjects({ slug, tags }: RelatedProjectsProps) {
  const projects = await getRelatedProjects(slug, tags);

  if (projects.length === 0) return null;

  return (
    <section aria-labelledby="related-heading" className="mt-20 border-t border-gray-100 pt-16 dark:border-gray-800">
      <h2
        id="related-heading"
        className="mb-8 text-2xl font-bold text-gray-900 dark:text-white"
      >
        Projets similaires
      </h2>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((project, i) => (
          <ProjectCard
            key={project.slug}
            project={project}
            priorityImage={i === 0}
          />
        ))}
      </div>
    </section>
  );
}

// ─── Fallback Suspense ────────────────────────────────────────────────────────

export function RelatedProjectsSkeleton() {
  return (
    <section aria-hidden className="mt-20 border-t border-gray-100 pt-16 dark:border-gray-800">
      <div className="mb-8 h-8 w-52 animate-pulse rounded-lg bg-gray-200 dark:bg-gray-800" />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <ProjectCardSkeleton delay="none" />
        <ProjectCardSkeleton delay="short" />
        <ProjectCardSkeleton delay="medium" />
      </div>
    </section>
  );
}
