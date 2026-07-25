'use client';

import { type ElementType, useEffect, useRef, useState } from 'react';
import {
  IconBrandReact,
  IconBrandNextjs,
  IconBrandTypescript,
  IconBrandTailwind,
  IconBrandPython,
  IconBrandNodejs,
  IconBrandDocker,
  IconBrandGithub,
  IconBrandAws,
  IconBrandGit,
} from '@tabler/icons-react';
import type { SkillItem } from '@/types/about';

// ─── Config ───────────────────────────────────────────────────────────────────

const LEVEL_LABELS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'Débutant',
  2: 'Intermédiaire',
  3: 'Avancé',
  4: 'Expert',
  5: 'Maître',
};

const LEVEL_PCT: Record<1 | 2 | 3 | 4 | 5, number> = {
  1: 20, 2: 40, 3: 60, 4: 80, 5: 100,
};

const ICON_MAP: Record<string, ElementType> = {
  'brand-react':      IconBrandReact,
  'brand-nextjs':     IconBrandNextjs,
  'brand-typescript': IconBrandTypescript,
  'brand-tailwind':   IconBrandTailwind,
  'brand-python':     IconBrandPython,
  'brand-nodejs':     IconBrandNodejs,
  'brand-docker':     IconBrandDocker,
  'brand-github':     IconBrandGithub,
  'brand-aws':        IconBrandAws,
  'brand-git':        IconBrandGit,
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function skillInitials(name: string): string {
  const words = name.split(/[\s./+]+/).filter(Boolean);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

// ─── SkillIcon ────────────────────────────────────────────────────────────────

function SkillIcon({ iconName, name }: { iconName?: string; name: string }) {
  if (iconName) {
    const Icon = ICON_MAP[iconName];
    if (Icon) {
      return (
        <Icon
          size={16}
          stroke={1.75}
          className="flex-shrink-0 text-gray-500 dark:text-gray-400"
          aria-hidden="true"
        />
      );
    }
  }
  return (
    <span
      className="flex h-4 w-4 flex-shrink-0 items-center justify-center rounded bg-gray-100 text-[9px] font-bold leading-none text-gray-500 dark:bg-gray-800 dark:text-gray-400"
      aria-hidden="true"
    >
      {skillInitials(name)}
    </span>
  );
}

// ─── Hook : animation barre ───────────────────────────────────────────────────

function useBarAnimation(targetPct: number) {
  const [width,  setWidth]  = useState(0);
  const ref                 = useRef<HTMLDivElement>(null);
  const fired               = useRef(false);

  useEffect(() => {
    fired.current = false;
    setWidth(0);

    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !fired.current) {
          fired.current = true;
          // Double-RAF ensures the 0% state is painted before the transition starts
          requestAnimationFrame(() =>
            requestAnimationFrame(() => setWidth(targetPct)),
          );
          observer.disconnect();
        }
      },
      { threshold: 0.5 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [targetPct]);

  return { ref, width };
}

// ─── SkillBar ─────────────────────────────────────────────────────────────────

export interface SkillBarProps {
  skill:    SkillItem;
  /** Classe Tailwind bg-* complète, ex: 'bg-cyan-500' */
  barColor: string;
}

export default function SkillBar({ skill, barColor }: SkillBarProps) {
  const pct          = LEVEL_PCT[skill.level];
  const { ref, width } = useBarAnimation(pct);

  return (
    <div ref={ref} className="flex flex-col gap-1.5">

      {/* Ligne : icône + nom + niveau + années */}
      <div className="flex items-center gap-2">
        <SkillIcon iconName={skill.icon} name={skill.name} />

        <span className="flex-1 truncate text-sm font-medium text-gray-800 dark:text-gray-200">
          {skill.name}
        </span>

        <span className="flex-shrink-0 text-xs text-gray-400 dark:text-gray-500">
          {LEVEL_LABELS[skill.level]}
          {skill.years !== undefined && (
            <span className="ml-1.5">
              ({skill.years} an{skill.years > 1 ? 's' : ''})
            </span>
          )}
        </span>
      </div>

      {/* Barre de progression */}
      <div
        className="h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800"
        role="progressbar"
        aria-label={skill.name}
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`h-full rounded-full ${barColor}`}
          style={{
            width:                    `${width}%`,
            transitionProperty:       'width',
            transitionDuration:       '800ms',
            transitionTimingFunction: 'cubic-bezier(0, 0, 0.2, 1)',
          }}
        />
      </div>
    </div>
  );
}
