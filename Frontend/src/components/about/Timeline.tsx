'use client';

import { useState } from 'react';
import {
  IconBriefcase,
  IconSchool,
  IconTrophy,
} from '@tabler/icons-react';
import type { TimelineItem } from '@/types/about';
import TimelineItemCard from './TimelineItem';

// ─── Types ────────────────────────────────────────────────────────────────────

type FilterValue = 'all' | 'experience' | 'education';

// ─── Config par type ──────────────────────────────────────────────────────────

const TYPE_CONFIG = {
  experience: {
    Icon:       IconBriefcase,
    circleBg:   'bg-violet-100 dark:bg-violet-900/40',
    circleText: 'text-violet-600 dark:text-violet-400',
    ring:       'ring-violet-200 dark:ring-violet-800',
  },
  education: {
    Icon:       IconSchool,
    circleBg:   'bg-teal-100 dark:bg-teal-900/40',
    circleText: 'text-teal-600 dark:text-teal-400',
    ring:       'ring-teal-200 dark:ring-teal-800',
  },
  achievement: {
    Icon:       IconTrophy,
    circleBg:   'bg-amber-100 dark:bg-amber-900/40',
    circleText: 'text-amber-600 dark:text-amber-400',
    ring:       'ring-amber-200 dark:ring-amber-800',
  },
} satisfies Record<TimelineItem['type'], {
  Icon:       React.ElementType;
  circleBg:   string;
  circleText: string;
  ring:       string;
}>;

const FILTERS: { value: FilterValue; label: string }[] = [
  { value: 'all',        label: 'Tout'       },
  { value: 'experience', label: 'Expérience' },
  { value: 'education',  label: 'Formation'  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function applyFilter(items: TimelineItem[], filter: FilterValue): TimelineItem[] {
  if (filter === 'all')        return items;
  if (filter === 'experience') return items.filter((i) => i.type === 'experience');
  return items.filter((i) => i.type === 'education' || i.type === 'achievement');
}

// ─── FilterBar ────────────────────────────────────────────────────────────────

interface FilterBarProps {
  active:   FilterValue;
  onChange: (f: FilterValue) => void;
  counts:   Record<FilterValue, number>;
}

function FilterBar({ active, onChange, counts }: FilterBarProps) {
  return (
    <div
      className="flex flex-wrap items-center gap-2"
      role="group"
      aria-label="Filtrer le parcours"
    >
      {FILTERS.map(({ value, label }) => (
        <button
          key={value}
          onClick={() => onChange(value)}
          aria-pressed={active === value}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500 ${
            active === value
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700'
          }`}
        >
          {label}
          <span
            className={`rounded-full px-1.5 py-0.5 text-xs tabular-nums ${
              active === value
                ? 'bg-indigo-500 text-indigo-100'
                : 'bg-gray-200 text-gray-500 dark:bg-gray-700 dark:text-gray-400'
            }`}
          >
            {counts[value]}
          </span>
        </button>
      ))}
    </div>
  );
}

// ─── TypeCircle ───────────────────────────────────────────────────────────────

function TypeCircle({ type }: { type: TimelineItem['type'] }) {
  const { Icon, circleBg, circleText, ring } = TYPE_CONFIG[type];
  return (
    <div
      className={`relative z-10 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full ring-4 ${circleBg} ${circleText} ${ring}`}
      aria-hidden="true"
    >
      <Icon size={18} stroke={1.75} />
    </div>
  );
}

// ─── Timeline ─────────────────────────────────────────────────────────────────

export interface TimelineProps {
  items: TimelineItem[];
}

export default function Timeline({ items }: TimelineProps) {
  const [filter, setFilter] = useState<FilterValue>('all');

  const filtered = applyFilter(items, filter);

  const counts: Record<FilterValue, number> = {
    all:        items.length,
    experience: items.filter((i) => i.type === 'experience').length,
    education:  items.filter((i) => i.type === 'education' || i.type === 'achievement').length,
  };

  return (
    <section aria-label="Parcours professionnel et formation">

      {/* Filtres */}
      <FilterBar active={filter} onChange={setFilter} counts={counts} />

      {/* Timeline */}
      <div className="relative mt-10">

        {/* Ligne verticale en pointillés — se termine avant le dernier cercle */}
        <div
          className="pointer-events-none absolute left-[19px] top-5 bottom-5 border-l-2 border-dashed border-gray-200 dark:border-gray-700"
          aria-hidden="true"
        />

        {filtered.length === 0 ? (
          <p className="py-12 text-center text-sm text-gray-400 dark:text-gray-500">
            Aucun élément dans cette catégorie.
          </p>
        ) : (
          <ol
            key={filter}
            className="flex flex-col gap-10"
            aria-label="Éléments du parcours"
          >
            {filtered.map((item, i) => (
              <li key={item.id} className="flex items-start gap-4 sm:gap-6">
                {/* Cercle indicateur positionné sur la ligne */}
                <TypeCircle type={item.type} />

                {/* Carte */}
                <TimelineItemCard item={item} index={i} />
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
