// app/loading.tsx
// Affiché par Next.js pendant les navigations client vers "/" (route change).
// Version allégée : silhouettes de section sans structure interne détaillée
// pour ne pas alourdir le bundle ni le TBT.
//
// NOTE : lors du rendu SSR initial, loading.tsx ne s'affiche PAS (la page
// HomePage est synchrone). Il sert uniquement aux navigations client.

import type { CSSProperties } from 'react';

// ─── Utilitaire ───────────────────────────────────────────────────────────────

function Pulse({ className, style }: { className: string; style?: CSSProperties }) {
  return (
    <div
      className={`animate-pulse rounded-lg bg-gray-200 dark:bg-gray-800 ${className}`}
      style={style}
    />
  );
}

// ─── Silhouettes de section ───────────────────────────────────────────────────

function HeroSkeleton() {
  return (
    <section className="relative flex min-h-screen items-center bg-white dark:bg-gray-950">
      <div className="mx-auto w-full max-w-screen-xl px-4 py-24 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Texte */}
          <div className="flex flex-col gap-8">
            <Pulse className="h-7 w-48 rounded-full" />
            <div className="space-y-3">
              <Pulse className="h-12 w-4/5" />
              <Pulse className="h-12 w-3/5" />
            </div>
            <div className="space-y-2">
              <Pulse className="h-5 w-full" />
              <Pulse className="h-5 w-3/4" />
            </div>
            <div className="flex gap-3">
              <Pulse className="h-11 w-44" />
              <Pulse className="h-11 w-36" />
            </div>
            <div className="flex flex-wrap gap-2">
              {[80, 88, 96, 72, 104, 84].map((w, i) => (
                <Pulse key={i} className="h-7 rounded-full" style={{ width: w }} />
              ))}
            </div>
          </div>
          {/* Terminal (desktop) */}
          <Pulse className="hidden h-80 rounded-2xl lg:block" />
        </div>
      </div>
    </section>
  );
}

function SectionSkeleton({
  bg = 'bg-white dark:bg-gray-950',
  cardCount = 3,
  gridCols  = 'sm:grid-cols-2 lg:grid-cols-3',
}: {
  bg?:        string;
  cardCount?: number;
  gridCols?:  string;
}) {
  return (
    <section className={bg}>
      <div className="mx-auto max-w-screen-xl px-4 py-24 sm:px-6 lg:px-8">
        {/* En-tête */}
        <div className="mb-12 flex flex-col items-center gap-4">
          <Pulse className="h-6 w-28 rounded-full" />
          <Pulse className="h-9 w-64" />
          <Pulse className="h-5 w-96 max-w-full" />
        </div>
        {/* Cartes */}
        <div className={`grid grid-cols-1 gap-5 ${gridCols}`}>
          {Array.from({ length: cardCount }).map((_, i) => (
            <Pulse key={i} className="h-64 rounded-2xl" />
          ))}
        </div>
      </div>
    </section>
  );
}

function AISkeleton() {
  return (
    <section className="bg-gray-900">
      <div className="mx-auto max-w-screen-xl px-4 py-24 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_420px] lg:gap-16">
          <div className="flex flex-col gap-6">
            <Pulse className="h-6 w-24 rounded-full bg-gray-700 dark:bg-gray-700" />
            <div className="space-y-3">
              <Pulse className="h-10 w-4/5 bg-gray-700 dark:bg-gray-700" />
              <Pulse className="h-10 w-3/5 bg-gray-700 dark:bg-gray-700" />
            </div>
            <div className="space-y-2">
              <Pulse className="h-5 w-full  bg-gray-700 dark:bg-gray-700" />
              <Pulse className="h-5 w-5/6   bg-gray-700 dark:bg-gray-700" />
            </div>
            <div className="space-y-3 pt-2">
              <Pulse className="h-11 w-64 rounded-xl bg-gray-700 dark:bg-gray-700" />
              <Pulse className="h-11 w-72 rounded-xl bg-gray-700 dark:bg-gray-700" />
              <Pulse className="h-11 w-56 rounded-xl bg-gray-700 dark:bg-gray-700" />
            </div>
            <Pulse className="h-12 w-52 rounded-xl bg-indigo-900/60" />
          </div>
          <Pulse className="hidden h-80 rounded-2xl bg-gray-800 dark:bg-gray-800 lg:block" />
        </div>
      </div>
    </section>
  );
}

// ─── Export ───────────────────────────────────────────────────────────────────

export default function HomeLoading() {
  return (
    <main aria-busy="true" aria-label="Chargement du portfolio…">
      <HeroSkeleton />
      <SectionSkeleton
        bg="bg-white dark:bg-gray-950"
        cardCount={3}
        gridCols="sm:grid-cols-2 lg:grid-cols-3"
      />
      <SectionSkeleton
        bg="bg-gray-50 dark:bg-gray-950/50"
        cardCount={4}
        gridCols="sm:grid-cols-2 lg:grid-cols-4"
      />
      <AISkeleton />
    </main>
  );
}
