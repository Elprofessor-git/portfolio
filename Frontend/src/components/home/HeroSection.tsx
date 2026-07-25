'use client';

import Link    from 'next/link';
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';

// ─── Terminal : chargement lazy, ssr:false ────────────────────────────────────
// Purement décoratif (aria-hidden) → ne bloque pas le chemin critique de rendu.
// Chargé APRÈS hydratation, hors du bundle initial.

const TerminalWindow = dynamic(
  () => import('./TerminalWindow'),
  {
    ssr:     false,
    loading: () => (
      // Placeholder de la même hauteur pendant le chargement du chunk
      <div
        className="w-full overflow-hidden rounded-2xl border border-gray-800 bg-gray-950"
        style={{ minHeight: '320px' }}
        aria-hidden="true"
      />
    ),
  },
);

// ─── Constantes ────────────────────────────────────────────────────────────────

const ANIMATED_WORDS = ['Next.js', 'FastAPI', 'Python', 'PostgreSQL'] as const;

const STACK = [
  { name: 'Next.js',    dot: 'bg-white',        cls: 'border-gray-600   bg-gray-800/60   text-gray-200'   },
  { name: 'FastAPI',    dot: 'bg-green-400',     cls: 'border-green-800  bg-green-950/60  text-green-300'  },
  { name: 'PostgreSQL', dot: 'bg-sky-400',       cls: 'border-sky-800    bg-sky-950/60    text-sky-300'    },
  { name: 'Python',     dot: 'bg-yellow-400',    cls: 'border-yellow-800 bg-yellow-950/60 text-yellow-300' },
  { name: 'TypeScript', dot: 'bg-blue-400',      cls: 'border-blue-800   bg-blue-950/60   text-blue-300'   },
  { name: 'Docker',     dot: 'bg-cyan-400',      cls: 'border-cyan-800   bg-cyan-950/60   text-cyan-300'   },
] as const;

// ─── Hook : mot animé ─────────────────────────────────────────────────────────
// `startDelay` : délai avant le 1er cycle — laisse le temps au navigateur
// de finir l'hydratation et d'atteindre l'interactivité (améliore le TTI).

function useAnimatedWord(
  words:       readonly string[],
  intervalMs = 2200,
  startDelay = 2500, // ms après le montage du composant
) {
  const [index,   setIndex]   = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval>;

    // On démarre l'intervalle seulement après startDelay
    const startId = setTimeout(() => {
      intervalId = setInterval(() => {
        setVisible(false);
        setTimeout(() => {
          setIndex((i) => (i + 1) % words.length);
          setVisible(true);
        }, 320);
      }, intervalMs);
    }, startDelay);

    return () => {
      clearTimeout(startId);
      clearInterval(intervalId);
    };
  }, [words, intervalMs, startDelay]);

  return { word: words[index], visible };
}

// ─── Badge disponibilité ──────────────────────────────────────────────────────

function AvailabilityBadge() {
  return (
    <div
      className="inline-flex items-center gap-2 rounded-full border border-green-200 bg-green-50 px-4 py-1.5 dark:border-green-800 dark:bg-green-950/50"
      role="status"
      aria-label="Disponible pour des missions"
    >
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
      </span>
      <span className="text-sm font-medium text-green-700 dark:text-green-400">
        Disponible pour des missions
      </span>
    </div>
  );
}

// ─── Titre animé ──────────────────────────────────────────────────────────────

function AnimatedTitle() {
  const { word, visible } = useAnimatedWord(ANIMATED_WORDS);

  return (
    <h1 className="text-4xl font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-5xl lg:text-6xl">
      <span className="block">Développeur</span>
      <span className="block">
        <span
          className={`inline-block bg-gradient-to-r from-indigo-600 to-violet-500 bg-clip-text text-transparent transition-all duration-300 ease-in-out ${
            visible ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'
          }`}
          aria-live="polite"
          aria-atomic="true"
        >
          {word}
        </span>
        {' '}
        <span className="text-gray-900 dark:text-white">Full-Stack</span>
      </span>
    </h1>
  );
}

// ─── Pilules de stack ─────────────────────────────────────────────────────────

function StackPills() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-xs font-semibold uppercase tracking-widest text-gray-400">Stack :</span>
      {STACK.map(({ name, dot, cls }) => (
        <span
          key={name}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${cls}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden="true" />
          {name}
        </span>
      ))}
    </div>
  );
}

// ─── Décorations de fond ──────────────────────────────────────────────────────

function BackgroundDecoration() {
  return (
    <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
      <div className="absolute -right-32 -top-32 h-[600px] w-[600px] rounded-full bg-indigo-100 opacity-40 blur-3xl dark:bg-indigo-900/30" />
      <div className="absolute -bottom-32 -left-32 h-[500px] w-[500px] rounded-full bg-violet-100 opacity-30 blur-3xl dark:bg-violet-900/20" />
      <div
        className="absolute inset-0 opacity-[0.03] dark:opacity-[0.06]"
        style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)',
          backgroundSize:  '32px 32px',
        }}
      />
    </div>
  );
}

// ─── Section Hero principale ──────────────────────────────────────────────────

export default function HeroSection() {
  return (
    <section
      className="relative flex min-h-screen items-center overflow-hidden"
      aria-label="Présentation"
    >
      <BackgroundDecoration />

      <div className="mx-auto w-full max-w-screen-xl px-4 py-24 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-16">

          {/* ── Colonne gauche : texte ──────────────────────────────────── */}
          <div className="flex flex-col gap-8">

            <div><AvailabilityBadge /></div>

            <AnimatedTitle />

            <p className="max-w-xl text-lg leading-relaxed text-gray-600 dark:text-gray-400">
              Je conçois des applications web{' '}
              <span className="font-medium text-gray-900 dark:text-white">robustes et bien pensées</span>{' '}
              — du back-end FastAPI avec RAG jusqu&apos;à l&apos;interface Next.js soignée au pixel.
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/projects"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition-all hover:-translate-y-0.5 hover:bg-indigo-700 hover:shadow-indigo-500/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
              >
                Voir mes projets
                <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden="true">
                  <path fillRule="evenodd" d="M3 10a.75.75 0 0 1 .75-.75h10.638L10.23 5.29a.75.75 0 1 1 1.04-1.08l5.5 5.25a.75.75 0 0 1 0 1.08l-5.5 5.25a.75.75 0 1 1-1.04-1.08l4.158-3.96H3.75A.75.75 0 0 1 3 10Z" clipRule="evenodd" />
                </svg>
              </Link>

              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-6 py-3 text-sm font-semibold text-gray-700 shadow-sm transition-all hover:-translate-y-0.5 hover:border-gray-400 hover:shadow dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:border-gray-600"
              >
                Me contacter
              </Link>
            </div>

            <div className="border-t border-gray-100 pt-4 dark:border-gray-800">
              <StackPills />
            </div>
          </div>

          {/* ── Colonne droite : terminal (desktop, lazy) ───────────────── */}
          <div className="hidden lg:block">
            <TerminalWindow />
          </div>

        </div>
      </div>

      {/* Indicateur de scroll */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2" aria-hidden="true">
        <div className="flex flex-col items-center gap-1.5">
          <span className="text-xs text-gray-400">Scroll</span>
          <svg viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5 animate-bounce text-gray-400">
            <path fillRule="evenodd" d="M10 3a.75.75 0 0 1 .75.75v10.638l3.96-4.158a.75.75 0 1 1 1.08 1.04l-5.25 5.5a.75.75 0 0 1-1.08 0l-5.25-5.5a.75.75 0 1 1 1.08-1.04l3.96 4.158V3.75A.75.75 0 0 1 10 3Z" clipRule="evenodd" />
          </svg>
        </div>
      </div>
    </section>
  );
}
