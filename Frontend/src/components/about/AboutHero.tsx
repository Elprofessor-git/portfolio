'use client';

import Image from 'next/image';
import { Fragment, useEffect, useRef, useState } from 'react';
import {
  IconBrandGithub,
  IconBrandLinkedin,
  IconBrandX,
  IconMail,
  IconDownload,
} from '@tabler/icons-react';

// ─── Constantes ───────────────────────────────────────────────────────────────

const SOCIAL_LINKS = [
  {
    href:     'https://github.com/Elprofessor-git',
    label:    'GitHub',
    Icon:     IconBrandGithub,
    tooltip:  'GitHub',
    external: true,
  },
  {
    href:     'https://linkedin.com/in/boubaker-dev',
    label:    'LinkedIn',
    Icon:     IconBrandLinkedin,
    tooltip:  'LinkedIn',
    external: true,
  },
  {
    href:     'https://x.com/boubaker_dev',
    label:    'Twitter / X',
    Icon:     IconBrandX,
    tooltip:  'Twitter / X',
    external: true,
  },
  {
    href:     'mailto:boubaker.dev@zohomail.com',
    label:    'Email',
    Icon:     IconMail,
    tooltip:  'boubaker.dev@zohomail.com',
    external: false,
  },
] as const;

const STATS = [
  { value: 5,  suffix: '',  label: "ans d'expérience"   },
  { value: 20, suffix: '+', label: 'projets livrés'      },
  { value: 15, suffix: '+', label: 'technos maîtrisées'  },
] as const;

// ─── Hook count-up ────────────────────────────────────────────────────────────

function useCountUp(target: number, duration = 1500) {
  const [count,  setCount]  = useState(0);
  const ref     = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || started.current) return;
        started.current = true;

        const startTime = performance.now();
        const tick = (now: number) => {
          const progress = Math.min((now - startTime) / duration, 1);
          // easeOutCubic — décélération naturelle
          const eased = 1 - Math.pow(1 - progress, 3);
          setCount(Math.round(eased * target));
          if (progress < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        observer.disconnect();
      },
      { threshold: 0.5 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [target, duration]);

  return { count, ref };
}

// ─── Badge disponibilité ──────────────────────────────────────────────────────

function AvailabilityBadge() {
  return (
    <div
      className="inline-flex items-center gap-2 rounded-full border border-green-200 bg-green-50 px-4 py-1.5 dark:border-green-800 dark:bg-green-950/50"
      role="status"
      aria-label="Disponible pour des missions"
    >
      <span className="relative flex h-2 w-2" aria-hidden="true">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
      </span>
      <span className="text-sm font-medium text-green-700 dark:text-green-400">
        Disponible pour des missions
      </span>
    </div>
  );
}

// ─── Liens sociaux ────────────────────────────────────────────────────────────

function SocialLinks() {
  return (
    <div className="flex items-center gap-2">
      {SOCIAL_LINKS.map(({ href, label, Icon, tooltip, external }) => (
        <div key={label} className="group relative">
          <a
            href={href}
            aria-label={label}
            {...(external
              ? { target: '_blank', rel: 'noopener noreferrer' }
              : {})}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
          >
            <Icon size={18} stroke={1.75} aria-hidden="true" />
          </a>
          {/* Tooltip */}
          <span
            className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-gray-900 px-2 py-1 text-xs text-white opacity-0 shadow-sm transition-opacity duration-150 group-hover:opacity-100 dark:bg-gray-700"
            role="tooltip"
          >
            {tooltip}
            {/* Flèche */}
            <span className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-gray-900 dark:border-t-gray-700" />
          </span>
        </div>
      ))}
    </div>
  );
}

// ─── Stat animée ─────────────────────────────────────────────────────────────

function StatItem({
  value,
  suffix,
  label,
}: {
  value:  number;
  suffix: string;
  label:  string;
}) {
  const { count, ref } = useCountUp(value);

  return (
    <div ref={ref} className="flex flex-col items-center gap-0.5">
      <span className="text-2xl font-extrabold tabular-nums text-gray-900 dark:text-white sm:text-3xl">
        {count}{suffix}
      </span>
      <span className="text-center text-xs font-medium text-gray-500 dark:text-gray-400 sm:text-sm">
        {label}
      </span>
    </div>
  );
}

// ─── AboutHero ───────────────────────────────────────────────────────────────

export default function AboutHero() {
  return (
    <section
      className="mx-auto w-full max-w-screen-xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24"
      aria-label="Introduction"
    >
      <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[2fr_3fr] lg:gap-16">

        {/* ── Colonne photo ─────────────────────────────────────────────── */}
        <div className="flex flex-col items-center gap-6">

          {/* Photo circulaire */}
          <div className="relative">
            <div className="relative h-[280px] w-[280px] overflow-hidden rounded-full border-4 border-white shadow-xl shadow-gray-200/80 ring-1 ring-gray-200 dark:border-gray-800 dark:shadow-gray-900/50 dark:ring-gray-700">
              <Image
                src="/profile.jpg"
                alt="Photo de Boubaker"
                fill
                sizes="280px"
                className="object-cover"
                priority
              />
            </div>
            {/* Halo décoratif */}
            <div
              className="pointer-events-none absolute inset-0 -z-10 rounded-full bg-indigo-100 blur-2xl opacity-50 dark:bg-indigo-900/30"
              aria-hidden="true"
            />
          </div>

          {/* Badge disponibilité */}
          <AvailabilityBadge />

          {/* Liens réseaux sociaux */}
          <SocialLinks />
        </div>

        {/* ── Colonne texte ─────────────────────────────────────────────── */}
        <div className="flex flex-col gap-6">

          {/* Titre */}
          <div className="flex flex-col gap-2">
            <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-4xl lg:text-5xl">
              Bonjour, je suis{' '}
              <span className="bg-gradient-to-r from-indigo-600 to-violet-500 bg-clip-text text-transparent">
                Boubaker
              </span>
            </h1>
            <p className="text-lg font-medium text-gray-500 dark:text-gray-400 sm:text-xl">
              Développeur Full-Stack spécialisé en IA et interfaces modernes
            </p>
          </div>

          {/* Bio */}
          <div className="flex flex-col gap-4 text-base leading-relaxed text-gray-600 dark:text-gray-400">
            <p>
              Je conçois des applications web de bout en bout — du schéma de base de données
              jusqu&apos;au composant React — en m&apos;attachant à la fois à la solidité du
              back-end et à la fluidité de l&apos;interface. Mon terrain de jeu : <strong className="font-semibold text-gray-800 dark:text-gray-200">FastAPI</strong>,{' '}
              <strong className="font-semibold text-gray-800 dark:text-gray-200">Next.js</strong> et{' '}
              <strong className="font-semibold text-gray-800 dark:text-gray-200">PostgreSQL + pgvector</strong> pour
              les projets qui embarquent de la recherche sémantique ou de l&apos;IA générative.
            </p>
            <p>
              Ce qui me passionne, c&apos;est transformer des idées complexes en produits lisibles :
              une API bien documentée, un design system cohérent, un pipeline CI/CD qu&apos;on
              n&apos;a plus besoin de surveiller. Je travaille en remote avec des startups et
              des équipes produit qui ont besoin d&apos;un développeur autonome capable de
              livrer rapidement sans sacrifier la qualité.
            </p>
            <p>
              En dehors du code, je contribue à des projets open-source, j&apos;explore les
              derniers papiers sur les LLM et je partage mes expériences sur des sujets
              comme le RAG ou l&apos;optimisation de requêtes vectorielles.
            </p>
          </div>

          {/* Stats */}
          <div className="flex items-center gap-6 rounded-xl border border-gray-100 bg-gray-50 px-6 py-4 dark:border-gray-800 dark:bg-gray-900/50 sm:gap-8">
            {STATS.map((stat, i) => (
              <Fragment key={stat.label}>
                <StatItem {...stat} />
                {i < STATS.length - 1 && (
                  <div
                    className="h-10 w-px bg-gray-200 dark:bg-gray-700"
                    aria-hidden="true"
                  />
                )}
              </Fragment>
            ))}
          </div>

          {/* Bouton CV */}
          <div>
            <a
              href="/cv.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition-all hover:-translate-y-0.5 hover:bg-indigo-700 hover:shadow-indigo-500/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              <IconDownload size={16} stroke={2} aria-hidden="true" />
              Télécharger mon CV
            </a>
          </div>
        </div>

      </div>
    </section>
  );
}
