import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import type { Metadata } from 'next';

import { getAllProjectSlugs, getProject } from '@/lib/api';
import { buildMetadata, buildOgUrl, siteConfig } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import type { TechStack } from '@/types/project';
import { compileMDX } from '@/lib/mdx';
import ProjectHeader from '@/components/project/ProjectHeader';
import ImageGallery from '@/components/project/ImageGallery';
import TableOfContents from '@/components/project/TableOfContents';
import RelatedProjects, { RelatedProjectsSkeleton } from '@/components/project/RelatedProjects';

// ─── ISR : revalidation toutes les heures ────────────────────────────────────

export const revalidate = 3600;

// ─── Types ────────────────────────────────────────────────────────────────────

interface PageProps {
  params: { slug: string };
}

// ─── SSG : pré-génération de toutes les routes ────────────────────────────────

export async function generateStaticParams() {
  try {
    const slugs = await getAllProjectSlugs();
    return slugs.map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

// ─── Métadonnées Open Graph ───────────────────────────────────────────────────

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  try {
    const project = await getProject(params.slug);
    return buildMetadata({
      title:       project.title,
      description: project.tagline ?? '',
      path:        `/projects/${project.slug}`,
      ogImage:     buildOgUrl({ title: project.title, subtitle: project.tagline, type: 'project' }),
    });
  } catch {
    return { title: 'Projet non trouvé' };
  }
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function ProjectPage({ params }: PageProps) {
  let project;
  try {
    project = await getProject(params.slug);
  } catch {
    notFound();
  }

  const { content, headings } = await compileMDX(project.content);

  const coverImage = project.images.find((img) => img.isCover) ?? project.images[0];

  return (
    <main className="mx-auto max-w-screen-xl px-4 py-12 sm:px-6 lg:px-8">

      {/* ── Données structurées Schema.org ─────────────────────────────────── */}
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: project.title,
        description: project.tagline,
        url: project.demo_url ?? `${siteConfig.url}/projects/${project.slug}`,
        author: { '@type': 'Person', name: 'Boubaker' },
        applicationCategory: 'WebApplication',
        operatingSystem: 'Web',
        ...(project.github_url && { codeRepository: project.github_url }),
        programmingLanguage: project.stack.map((s: TechStack) => s.name),
        ...(project.startedAt && { dateCreated: project.startedAt }),
        ...(coverImage && { image: coverImage.src }),
      }} />

      {/* ── En-tête : breadcrumb, statut, titre, tags, stack, boutons, cover ── */}
      <ProjectHeader project={project} />

      {/* ── Layout 2 colonnes ──────────────────────────────────────────────── */}
      <div className="lg:grid lg:grid-cols-[1fr_280px] lg:gap-12 lg:items-start">

        {/* ── Colonne gauche : MDX + galerie ───────────────────────────────── */}
        <div className="min-w-0">
          <article
            className="
              prose prose-gray max-w-none dark:prose-invert
              prose-headings:font-bold prose-headings:tracking-tight
              prose-headings:scroll-mt-24
              prose-a:text-indigo-600 prose-a:no-underline hover:prose-a:underline
              prose-pre:p-0 prose-pre:bg-transparent prose-pre:shadow-none
              dark:prose-code:bg-gray-800
            "
          >
            {content}
          </article>

          <ImageGallery images={project.images} />
        </div>

        {/* ── Colonne droite : table des matières sticky ───────────────────── */}
        <TableOfContents headings={headings} />
      </div>

      {/* ── Projets similaires (non bloquant) ──────────────────────────────── */}
      <Suspense fallback={<RelatedProjectsSkeleton />}>
        <RelatedProjects slug={project.slug} tags={project.tags} />
      </Suspense>

    </main>
  );
}
