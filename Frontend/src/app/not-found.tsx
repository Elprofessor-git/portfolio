// app/not-found.tsx
// Affiché par Next.js pour toute URL inconnue (404).
// Server Component — pas de 'use client' nécessaire.

import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex min-h-[calc(100dvh-4rem)] flex-col items-center justify-center px-4 text-center">

      {/* Numéro 404 décoratif */}
      <p className="bg-gradient-to-br from-indigo-500 to-violet-600 bg-clip-text text-[8rem] font-extrabold leading-none tracking-tight text-transparent sm:text-[10rem]">
        404
      </p>

      {/* Titre */}
      <h1 className="mt-4 text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">
        Cette page n&apos;existe pas
      </h1>

      {/* Sous-titre */}
      <p className="mt-3 max-w-md text-base text-gray-500 dark:text-gray-400">
        L&apos;URL que vous avez demandée est introuvable. Elle a peut-être été déplacée,
        supprimée, ou vous avez suivi un lien qui ne mène nulle part.
      </p>

      {/* Suggestion assistant IA */}
      <div className="mt-6 rounded-2xl border border-indigo-100 bg-indigo-50 px-5 py-4 text-sm text-indigo-700 dark:border-indigo-900/40 dark:bg-indigo-950/30 dark:text-indigo-300">
        <p className="flex items-center justify-center gap-2">
          {/* Icône sparkle */}
          <svg
            viewBox="0 0 20 20"
            fill="currentColor"
            className="h-4 w-4 shrink-0"
            aria-hidden="true"
          >
            <path d="M15.98 1.804a1 1 0 0 0-1.96 0l-.24 1.192a1 1 0 0 1-.784.785l-1.192.238a1 1 0 0 0 0 1.962l1.192.238a1 1 0 0 1 .785.785l.238 1.192a1 1 0 0 0 1.962 0l.238-1.192a1 1 0 0 1 .785-.785l1.192-.238a1 1 0 0 0 0-1.962l-1.192-.238a1 1 0 0 1-.785-.785L15.98 1.804ZM5.98 5.804a1 1 0 0 0-1.96 0l-.24 1.192a1 1 0 0 1-.784.785l-1.192.238a1 1 0 0 0 0 1.962l1.192.238a1 1 0 0 1 .785.785l.238 1.192a1 1 0 0 0 1.962 0l.238-1.192a1 1 0 0 1 .785-.785l1.192-.238a1 1 0 0 0 0-1.962l-1.192-.238a1 1 0 0 1-.785-.785L5.98 5.804ZM10 13a1 1 0 0 1 1 1v.5a.5.5 0 0 0 1 0V14a1 1 0 0 1 1-1h.5a.5.5 0 0 0 0-1H13a1 1 0 0 1-1-1v-.5a.5.5 0 0 0-1 0V11a1 1 0 0 1-1 1h-.5a.5.5 0 0 0 0 1H10Z" />
          </svg>
          Vous cherchez un projet spécifique ? Mon assistant IA peut vous aider.
        </p>
      </div>

      {/* Actions */}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          {/* Icône home */}
          <svg
            viewBox="0 0 20 20"
            fill="currentColor"
            className="h-4 w-4"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M9.293 2.293a1 1 0 0 1 1.414 0l7 7A1 1 0 0 1 17 11h-1v6a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1v-3a1 1 0 0 0-1-1H9a1 1 0 0 0-1 1v3a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-6H3a1 1 0 0 1-.707-1.707l7-7Z"
              clipRule="evenodd"
            />
          </svg>
          Retour à l&apos;accueil
        </Link>

        <Link
          href="/projects"
          className="inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
        >
          Voir les projets
        </Link>
      </div>

    </main>
  );
}
