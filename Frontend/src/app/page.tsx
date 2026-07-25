import { Suspense } from 'react';
import dynamic from 'next/dynamic';
import type { Metadata } from 'next';

import { JsonLd } from '@/components/seo/JsonLd';
import { siteConfig, buildOgUrl } from '@/lib/seo';

// HeroSection : import statique pour un rendu SSR immédiat (LCP critique).
// Étant 'use client', Next.js le bundle dans un chunk séparé de toute façon,
// mais sans dynamic() il est inclus dans le <head> preload dès le premier HTML.
import HeroSection from '@/components/home/HeroSection';

import FeaturedProjects, { FeaturedProjectsSkeleton } from '@/components/home/FeaturedProjects';
import SkillsSection,    { SkillsSectionSkeleton }    from '@/components/home/SkillsSection';

// ─── Métadonnées ──────────────────────────────────────────────────────────────

export const metadata: Metadata = {
  title:       'Boubaker — Développeur Full-Stack',
  description:
    'Portfolio de Boubaker, développeur full-stack spécialisé en Next.js, FastAPI et PostgreSQL. ' +
    'Découvrez mes projets, mes compétences et discutez avec mon assistant IA.',
  alternates: { canonical: siteConfig.url },
  openGraph: {
    images: [{ url: buildOgUrl({ title: 'Boubaker', subtitle: 'Développeur Full-Stack & IA' }), width: 1200, height: 630 }],
  },
};

// ─── AISection : chargée en lazy — hors du chemin critique ───────────────────
// Scroll vers le bas nécessaire avant utilisation → différer son JS est sûr.

const AISection = dynamic(
  () => import('@/components/home/AISection'),
  { ssr: true },
);

// ─── Séparateur discret ───────────────────────────────────────────────────────

function Divider() {
  return (
    <hr className="mx-auto w-24 border-t border-gray-200 dark:border-gray-800" />
  );
}

// ─── Page d'accueil ───────────────────────────────────────────────────────────

export default function HomePage() {
  return (
    <main>

      {/* ── Données structurées Schema.org ─────────────────────────────────── */}
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: 'Boubaker',
        url: siteConfig.url,
        jobTitle: 'Développeur Full-Stack',
        description: siteConfig.description,
        sameAs: [
          'https://github.com/boubaker-dev',
          'https://linkedin.com/in/boubaker-dev',
        ],
        knowsAbout: ['Next.js', 'FastAPI', 'PostgreSQL', 'IA', 'RAG'],
      }} />
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        url: siteConfig.url,
        name: `Portfolio ${siteConfig.name}`,
        potentialAction: {
          '@type': 'SearchAction',
          target: `${siteConfig.url}/projects?search={query}`,
          'query-input': 'required name=query',
        },
      }} />

      {/* 1 — Hero ─────────────────────────────────────────────────────────── */}
      {/* Import statique → JS hero inclus dans le preload initial → meilleur LCP */}
      <HeroSection />

      {/* Séparateur subtil (même fond blanc hero/projets) */}
      <Divider />

      {/* 2 — Projets mis en avant ─────────────────────────────────────────── */}
      <Suspense fallback={<FeaturedProjectsSkeleton />}>
        <FeaturedProjects />
      </Suspense>

      {/* 3 — Stack technique ──────────────────────────────────────────────── */}
      <Suspense fallback={<SkillsSectionSkeleton />}>
        <SkillsSection />
      </Suspense>

      {/* 4 — Assistant IA ─────────────────────────────────────────────────── */}
      <AISection />

    </main>
  );
}
