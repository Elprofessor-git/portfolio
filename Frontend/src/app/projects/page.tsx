import { Suspense } from 'react';
import type { Metadata } from 'next';
import { getProjectsPage, getProjectTags } from '@/lib/api';
import ProjectsClient from './ProjectsClient';

// ─── ISR ──────────────────────────────────────────────────────────────────────
// Revalide toutes les 60 secondes — données fraîches sans rebuild complet.
export const revalidate = 60;

// ─── Métadonnées ──────────────────────────────────────────────────────────────

const OG_TITLE    = 'Mes projets';
const OG_SUBTITLE = 'Applications full-stack, APIs, DevOps & IA';
const OG_IMAGE    = `/og?title=${encodeURIComponent(OG_TITLE)}&subtitle=${encodeURIComponent(OG_SUBTITLE)}&type=page`;

export const metadata: Metadata = {
  title:       'Projets',
  description: 'Découvrez mes projets de développement web et logiciel — '
             + 'applications full-stack, APIs, outils DevOps et expérimentations IA.',
  openGraph: {
    title:       OG_TITLE,
    description: 'Découvrez mes projets de développement web et logiciel.',
    type:        'website',
    images:      [{ url: OG_IMAGE, width: 1200, height: 630, alt: 'Galerie de projets' }],
  },
  twitter: {
    card:        'summary_large_image',
    title:       OG_TITLE,
    description: 'Découvrez mes projets de développement web et logiciel.',
    images:      [OG_IMAGE],
  },
};

// ─── Squelette Suspense ───────────────────────────────────────────────────────
//
// Affiché le temps que le composant client hydrate (~quelques ms).
// Aucun import de composant client — ce squelette est du JSX pur.

function ProjectsPageSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-8" aria-hidden="true">
      {/* FilterBar placeholder */}
      <div className="flex flex-col gap-4">
        <div className="flex gap-3">
          <div className="h-11 flex-1 rounded-xl bg-gray-200 dark:bg-gray-800" />
          <div className="h-11 w-44 rounded-xl bg-gray-200 dark:bg-gray-800" />
          <div className="h-11 w-24 rounded-xl bg-gray-200 dark:bg-gray-800" />
        </div>
        <div className="flex flex-wrap gap-2">
          {[70, 56, 70, 60].map((w, i) => (
            <div
              key={i}
              style={{ width: `${w}px` }}
              className="h-8 rounded-full bg-gray-200 dark:bg-gray-800"
            />
          ))}
        </div>
      </div>

      {/* Grille de cards placeholder (1 rangée) */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div
            key={i}
            className="flex flex-col overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800"
          >
            <div className="aspect-video w-full bg-gray-200 dark:bg-gray-800" />
            <div className="flex flex-col gap-3 p-5">
              <div className="h-5 w-3/4 rounded-md bg-gray-200 dark:bg-gray-700" />
              <div className="h-4 w-full rounded-md bg-gray-100 dark:bg-gray-800" />
              <div className="h-4 w-4/5 rounded-md bg-gray-100 dark:bg-gray-800" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Page (Server Component) ──────────────────────────────────────────────────

export default async function ProjectsPage() {
  /**
   * Fetch parallèle côté serveur avec dégradation gracieuse :
   * si le backend est indisponible, la page se charge quand même —
   * le client SWR tentera un re-fetch automatiquement.
   */
  const [tagsResult, initialResult] = await Promise.allSettled([
    getProjectTags(),
    getProjectsPage(12, 0),
  ]);

  const tags    = tagsResult.status    === 'fulfilled'
    ? tagsResult.value
    : [];

  const initial = initialResult.status === 'fulfilled'
    ? initialResult.value
    : { items: [], total: 0 };

  return (
    <main className="mx-auto max-w-screen-xl px-4 py-12 sm:px-6 lg:px-8">

      {/* ── En-tête ─────────────────────────────────────────────────────── */}
      <header className="mb-12">
        <h1 className="text-4xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-5xl">
          Mes projets
        </h1>
        <p className="mt-3 max-w-2xl text-lg text-gray-500 dark:text-gray-400">
          Découvrez l&apos;ensemble de mes réalisations en développement web,
          logiciel et DevOps.
        </p>
      </header>

      {/*
       * ── Partie interactive ─────────────────────────────────────────────
       *
       * <Suspense> requis car ProjectsClient monte useProjects() qui appelle
       * useSearchParams() — Next.js impose une boundary Suspense pour les
       * composants qui lisent les paramètres URL côté client.
       *
       * Le fallback est le squelette statique ci-dessus, visible uniquement
       * pendant la courte fenêtre entre le rendu serveur et l'hydratation.
       * En pratique, avec le fallback SWR, la grille s'affiche immédiatement.
       */}
      <Suspense fallback={<ProjectsPageSkeleton />}>
        <ProjectsClient tags={tags} initialData={initial} />
      </Suspense>

    </main>
  );
}
