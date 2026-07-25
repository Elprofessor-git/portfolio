import type { Metadata } from 'next';
import { Suspense }      from 'react';

import { buildMetadata, buildOgUrl } from '@/lib/seo';

import AboutHero  from '@/components/about/AboutHero';
import Timeline   from '@/components/about/Timeline';
import SkillsGrid from '@/components/about/SkillsGrid';
import WorkValues from '@/components/about/WorkValues';
import CVDownload from '@/components/about/CVDownload';
import { timeline } from '@/data/about';

// ─── Config route segment ─────────────────────────────────────────────────────

export const revalidate = 86400; // 24 h — le About change rarement

// ─── Métadonnées ──────────────────────────────────────────────────────────────

export const metadata: Metadata = buildMetadata({
  title:       'À propos',
  description: "Développeur Full-Stack passionné par la création d'applications web robustes, " +
               "d'interfaces modernes et de systèmes IA. Découvrez mon parcours, mes compétences " +
               "et ma façon de travailler.",
  path:        '/about',
  ogImage:     buildOgUrl({
    title:    'À propos',
    subtitle: 'Développeur Full-Stack & IA — Parcours, compétences, valeurs',
    type:     'page',
  }),
});

// ─── Composants locaux ────────────────────────────────────────────────────────

interface SectionHeadingProps {
  id:       string;
  title:    string;
  subtitle: string;
}

function SectionHeading({ id, title, subtitle }: SectionHeadingProps) {
  return (
    <div className="mb-10 flex flex-col gap-2">
      <h2
        id={id}
        className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl"
      >
        {title}
      </h2>
      <p className="text-base text-gray-500 dark:text-gray-400">{subtitle}</p>
    </div>
  );
}

function Divider() {
  return (
    <div
      className="h-px bg-gradient-to-r from-transparent via-gray-200 to-transparent dark:via-gray-700"
      aria-hidden="true"
    />
  );
}

// Squelette affiché pendant la résolution de SkillsGrid (futur-proofing Suspense)
function SkillsFallback() {
  return (
    <div className="mt-6 grid animate-pulse grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <div className="h-4 w-4 rounded bg-gray-200 dark:bg-gray-700" />
            <div className="h-4 w-1/2 rounded-md bg-gray-200 dark:bg-gray-700" />
          </div>
          <div className="h-1.5 w-full rounded-full bg-gray-100 dark:bg-gray-800" />
        </div>
      ))}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AboutPage() {
  return (
    <main>

      {/* ── Hero ─────────────────────────────────────── container interne */}
      <AboutHero />

      {/* ── Contenu ──────────────────────────────────────────────────────── */}
      <div className="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8">

        <Divider />

        {/* Parcours ──────────────────────────────────────── id="parcours" */}
        <section
          id="parcours"
          aria-labelledby="parcours-heading"
          className="py-16 sm:py-20"
        >
          <SectionHeading
            id="parcours-heading"
            title="Mon parcours"
            subtitle="Expériences, formations et certifications qui ont façonné mes compétences."
          />
          <Timeline items={timeline} />
        </section>

        <Divider />

        {/* Compétences ────────────────────────────────── id="competences" */}
        <section
          id="competences"
          aria-labelledby="competences-heading"
          className="py-16 sm:py-20"
        >
          <SectionHeading
            id="competences-heading"
            title="Mes compétences"
            subtitle="Un aperçu des technologies que j'utilise au quotidien, classées par domaine."
          />
          <Suspense fallback={<SkillsFallback />}>
            <SkillsGrid />
          </Suspense>
        </section>

        <Divider />

        {/* Valeurs ──────────────────────────────────────────── id="valeurs" */}
        <div id="valeurs" className="py-16 sm:py-20">
          <WorkValues />
        </div>

        <Divider />

        {/* CV Download ──────────────────────────────── avant le footer */}
        <div className="py-16 sm:py-20">
          <CVDownload />
        </div>

      </div>
    </main>
  );
}
