'use client';

import { type ElementType, useEffect, useState } from 'react';
import {
  IconBrandReact,
  IconServer,
  IconDatabase,
  IconCloud,
  IconTool,
  IconBook2,
} from '@tabler/icons-react';
import type { SkillCategory, SkillItem } from '@/types/about';
import type { Skill } from '@/types/skill';
import { skillCategories as FALLBACK } from '@/data/about';
import SkillBar from './SkillBar';

// ─── Types ────────────────────────────────────────────────────────────────────

type CategoryKey = SkillCategory['category'];

// ─── Config styles ────────────────────────────────────────────────────────────
// Toutes les classes sont des chaînes complètes pour que Tailwind JIT les scanne.

const CATEGORY_STYLES: Record<CategoryKey, {
  tabActive:   string;
  tabInactive: string;
  barColor:    string;
}> = {
  frontend: {
    tabActive:   'bg-cyan-500 text-white shadow-sm',
    tabInactive: 'text-cyan-700 hover:bg-cyan-50 dark:text-cyan-400 dark:hover:bg-cyan-900/30',
    barColor:    'bg-cyan-500',
  },
  backend: {
    tabActive:   'bg-emerald-500 text-white shadow-sm',
    tabInactive: 'text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-900/30',
    barColor:    'bg-emerald-500',
  },
  database: {
    tabActive:   'bg-violet-500 text-white shadow-sm',
    tabInactive: 'text-violet-700 hover:bg-violet-50 dark:text-violet-400 dark:hover:bg-violet-900/30',
    barColor:    'bg-violet-500',
  },
  devops: {
    tabActive:   'bg-orange-500 text-white shadow-sm',
    tabInactive: 'text-orange-700 hover:bg-orange-50 dark:text-orange-400 dark:hover:bg-orange-900/30',
    barColor:    'bg-orange-500',
  },
  other: {
    tabActive:   'bg-slate-500 text-white shadow-sm',
    tabInactive: 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800/50',
    barColor:    'bg-slate-500',
  },
};

// Correspondance entre le nom d'icône Tabler (stocké dans data/about.ts) et le composant
const TAB_ICON_MAP: Record<string, ElementType> = {
  'brand-react': IconBrandReact,
  'server':      IconServer,
  'database':    IconDatabase,
  'cloud':       IconCloud,
  'tool':        IconTool,
};

const LEARNING = ['Rust', 'LangGraph', 'Kubernetes'] as const;

// ─── Transformation API → SkillCategory[] ────────────────────────────────────

/**
 * Regroupe la liste plate Skill[] du backend en SkillCategory[], en enrichissant
 * chaque item avec les champs `icon` et `years` absents de l'API (pris du fallback).
 */
function groupSkills(rawSkills: Skill[], fallback: SkillCategory[]): SkillCategory[] {
  const categoryMeta = new Map(fallback.map((c) => [c.category, c]));
  const skillMeta    = new Map(
    fallback.flatMap((c) => c.skills.map((s) => [s.name.toLowerCase(), s])),
  );

  const grouped = new Map<string, Skill[]>();
  for (const s of rawSkills) {
    const bucket = grouped.get(s.category);
    if (bucket) bucket.push(s);
    else grouped.set(s.category, [s]);
  }

  const order  = fallback.map((c) => c.category);
  const result: SkillCategory[] = [];

  grouped.forEach((skills, cat) => {
    const meta = categoryMeta.get(cat as CategoryKey);
    result.push({
      category: cat as CategoryKey,
      label:    meta?.label ?? cat,
      icon:     meta?.icon  ?? 'tool',
      color:    meta?.color ?? 'bg-gray-500',
      skills:   skills.map((s: Skill): SkillItem => {
        const local = skillMeta.get(s.name.toLowerCase());
        return { name: s.name, level: s.level, icon: local?.icon, years: local?.years };
      }),
    });
  });

  result.sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category));
  return result;
}

// ─── TabBar ───────────────────────────────────────────────────────────────────

interface TabBarProps {
  categories: SkillCategory[];
  active:     CategoryKey;
  onChange:   (cat: CategoryKey) => void;
}

function TabBar({ categories, active, onChange }: TabBarProps) {
  return (
    <div
      className="flex flex-wrap gap-2"
      role="tablist"
      aria-label="Catégories de compétences"
    >
      {categories.map(({ category, label, icon }) => {
        const styles   = CATEGORY_STYLES[category];
        const TabIcon  = TAB_ICON_MAP[icon];
        const isActive = active === category;

        return (
          <button
            key={category}
            role="tab"
            id={`tab-${category}`}
            aria-selected={isActive}
            aria-controls={`panel-${category}`}
            onClick={() => onChange(category)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500 ${
              isActive ? styles.tabActive : `bg-transparent ${styles.tabInactive}`
            }`}
          >
            {TabIcon && <TabIcon size={15} stroke={1.75} aria-hidden="true" />}
            {label}
          </button>
        );
      })}
    </div>
  );
}

// ─── LearningSection ─────────────────────────────────────────────────────────

function LearningSection() {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-gray-200 bg-gray-50 px-5 py-3.5 dark:border-gray-700 dark:bg-gray-900/50">
      <span className="flex items-center gap-1.5 text-sm font-medium text-gray-500 dark:text-gray-400">
        <IconBook2 size={16} stroke={1.75} aria-hidden="true" />
        En cours d&apos;apprentissage
      </span>
      <div className="flex flex-wrap gap-2">
        {LEARNING.map((tech) => (
          <span
            key={tech}
            className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-0.5 text-sm font-medium text-indigo-600 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-400"
          >
            {tech}
          </span>
        ))}
      </div>
    </div>
  );
}

// ─── SkillsGrid ───────────────────────────────────────────────────────────────

export default function SkillsGrid() {
  const [categories, setCategories] = useState<SkillCategory[]>(FALLBACK);
  const [activeTab,  setActiveTab]  = useState<CategoryKey>(
    FALLBACK[0]?.category ?? 'frontend',
  );

  // Tente de récupérer les skills depuis l'API ; conserve le fallback statique en cas d'erreur
  useEffect(() => {
    let cancelled = false;

    fetch('/api/skills')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<Skill[]>;
      })
      .then((rawSkills) => {
        if (cancelled || !Array.isArray(rawSkills) || rawSkills.length === 0) return;
        const grouped = groupSkills(rawSkills, FALLBACK);
        if (grouped.length > 0) setCategories(grouped);
      })
      .catch(() => {
        /* fallback déjà en place — rien à faire */
      });

    return () => { cancelled = true; };
  }, []);

  const activeCat = categories.find((c) => c.category === activeTab) ?? categories[0];
  if (!activeCat) return null;

  const styles = CATEGORY_STYLES[activeCat.category];

  return (
    <section aria-label="Compétences techniques">

      {/* Onglets de navigation */}
      <TabBar
        categories={categories}
        active={activeTab}
        onChange={setActiveTab}
      />

      {/* Panneau de compétences — key force le remontage à chaque changement d'onglet,
          ce qui réinitialise les animations des barres et déclenche le fade-in-up */}
      <div
        key={activeTab}
        id={`panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`tab-${activeTab}`}
        className="mt-6 animate-fade-in-up"
      >
        <div className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
          {activeCat.skills.map((skill) => (
            <SkillBar
              key={skill.name}
              skill={skill}
              barColor={styles.barColor}
            />
          ))}
        </div>
      </div>

      {/* Technologies en cours d'apprentissage */}
      <div className="mt-8">
        <LearningSection />
      </div>

    </section>
  );
}
