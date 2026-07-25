'use client';

// app/error.tsx
// Boundary d'erreur au niveau de l'app entière.
// Next.js le rend quand un Server Component ou une route lève une exception
// non attrapée. `reset()` re-tente le rendu du segment en erreur.

import { useEffect } from 'react';

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  // Log côté client pour le monitoring (Sentry, etc.)
  useEffect(() => {
    console.error('[ErrorBoundary]', error);
  }, [error]);

  return (
    <main className="flex min-h-[calc(100dvh-4rem)] flex-col items-center justify-center px-4 text-center">

      {/* Illustration emoji */}
      <p className="text-6xl" role="img" aria-label="Visage perplexe">
        🤔
      </p>

      {/* Titre */}
      <h1 className="mt-6 text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">
        Quelque chose s&apos;est mal passé
      </h1>

      {/* Message explicatif */}
      <p className="mt-3 max-w-md text-base text-gray-500 dark:text-gray-400">
        Une erreur inattendue s&apos;est produite lors du chargement de cette page.
        Ça arrive parfois — un simple rechargement suffit généralement à régler le problème.
      </p>

      {/* Détail technique (uniquement en dev) */}
      {process.env.NODE_ENV === 'development' && error.message && (
        <pre className="mt-4 max-w-lg overflow-x-auto rounded-xl border border-red-200 bg-red-50 p-4 text-left text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
          {error.message}
          {error.digest ? `\n\ndigest: ${error.digest}` : ''}
        </pre>
      )}

      {/* Actions */}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <button
          onClick={reset}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          {/* Icône refresh */}
          <svg
            viewBox="0 0 20 20"
            fill="currentColor"
            className="h-4 w-4"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M15.312 11.424a5.5 5.5 0 0 1-9.201 2.466l-.312-.311h2.433a.75.75 0 0 0 0-1.5H3.989a.75.75 0 0 0-.75.75v4.242a.75.75 0 0 0 1.5 0v-2.43l.31.31a7 7 0 0 0 11.712-3.138.75.75 0 0 0-1.449-.39Zm1.23-3.723a.75.75 0 0 0 .219-.53V2.929a.75.75 0 0 0-1.5 0V5.36l-.31-.31A7 7 0 0 0 3.239 8.188a.75.75 0 1 0 1.448.389A5.5 5.5 0 0 1 13.89 6.11l.311.31h-2.432a.75.75 0 0 0 0 1.5h4.243a.75.75 0 0 0 .53-.219Z"
              clipRule="evenodd"
            />
          </svg>
          Réessayer
        </button>

        <a
          href="/"
          className="inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
        >
          Retour à l&apos;accueil
        </a>
      </div>

    </main>
  );
}
