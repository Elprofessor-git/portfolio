'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import {
  IconChevronRight,
  IconMapPin,
  IconCalendar,
} from '@tabler/icons-react';
import type { TimelineItem } from '@/types/about';

// ─── Helpers : dates ──────────────────────────────────────────────────────────

const MONTHS_FR = [
  'Jan.', 'Fév.', 'Mar.', 'Avr.', 'Mai', 'Juin',
  'Juil.', 'Août', 'Sep.', 'Oct.', 'Nov.', 'Déc.',
] as const;

function parseYM(ym: string): Date {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m - 1, 1);
}

function fmtMonth(ym: string): string {
  const d = parseYM(ym);
  return `${MONTHS_FR[d.getMonth()]} ${d.getFullYear()}`;
}

function durationStr(start: string, end: string): string {
  const s      = parseYM(start);
  const e      = end === 'present' ? new Date() : parseYM(end);
  const months = Math.max(1, Math.round(
    (e.getTime() - s.getTime()) / (30.44 * 24 * 3600 * 1000),
  ));
  if (months < 12) return `${months} mois`;
  const y    = Math.floor(months / 12);
  const m    = months % 12;
  const yStr = `${y} an${y > 1 ? 's' : ''}`;
  return m > 0 ? `${yStr} ${m} mois` : yStr;
}

// ─── Helpers : logo ───────────────────────────────────────────────────────────

const LOGO_BG: Record<TimelineItem['type'], string> = {
  experience:  'bg-violet-500',
  education:   'bg-teal-500',
  achievement: 'bg-amber-500',
};

function getInitials(name: string): string {
  const words = name.split(/[\s\-–—·]+/).filter(Boolean);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

// ─── Hook : in-view ───────────────────────────────────────────────────────────

function useInView<T extends HTMLElement = HTMLElement>(threshold = 0.15) {
  const ref    = useRef<T>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);

  return { ref, inView };
}

// ─── OrgLogo ─────────────────────────────────────────────────────────────────

function OrgLogo({
  name,
  logoUrl,
  type,
}: {
  name:    string;
  logoUrl?: string;
  type:    TimelineItem['type'];
}) {
  if (logoUrl) {
    return (
      <div className="relative h-10 w-10 flex-shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
        <Image
          src={logoUrl}
          alt={`Logo ${name}`}
          fill
          sizes="40px"
          className="object-contain p-1"
        />
      </div>
    );
  }

  return (
    <div
      className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg text-sm font-bold text-white ${LOGO_BG[type]}`}
      aria-hidden="true"
    >
      {getInitials(name)}
    </div>
  );
}

// ─── Period ───────────────────────────────────────────────────────────────────

function Period({ start, end }: { start: string; end: string }) {
  const startLabel = fmtMonth(start);
  const endLabel   = end === 'present' ? 'Présent' : fmtMonth(end);
  const duration   = durationStr(start, end);
  const isPresent  = end === 'present';

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
      <span className="inline-flex items-center gap-1">
        <IconCalendar size={13} stroke={1.75} aria-hidden="true" />
        <time dateTime={start}>{startLabel}</time>
        <span aria-hidden="true">–</span>
        <time dateTime={isPresent ? undefined : end}>{endLabel}</time>
      </span>

      {isPresent ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700 dark:bg-green-900/40 dark:text-green-400">
          <span className="h-1.5 w-1.5 rounded-full bg-green-500" aria-hidden="true" />
          En cours
        </span>
      ) : (
        <span className="text-gray-400 dark:text-gray-500">({duration})</span>
      )}
    </div>
  );
}

// ─── TimelineItemCard ─────────────────────────────────────────────────────────

export interface TimelineItemCardProps {
  item:  TimelineItem;
  index: number;
}

export default function TimelineItemCard({ item, index }: TimelineItemCardProps) {
  const { ref, inView } = useInView<HTMLElement>();

  return (
    <article
      ref={ref}
      style={{ transitionDelay: `${index * 100}ms` }}
      className={`flex-1 rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition-all duration-500 ease-out dark:border-gray-800 dark:bg-gray-900/80 ${
        inView
          ? 'translate-x-0 opacity-100'
          : 'translate-x-8 opacity-0'
      }`}
      aria-label={`${item.title} chez ${item.organization}`}
    >
      {/* ── En-tête ─────────────────────────────────────────────────────── */}
      <div className="flex items-start gap-3">
        <OrgLogo name={item.organization} logoUrl={item.logo_url} type={item.type} />

        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold text-gray-900 dark:text-white">
            {item.title}
          </h3>
          <p className="text-sm font-medium text-gray-600 dark:text-gray-300">
            {item.organization}
          </p>
          <div className="mt-0.5 flex items-center gap-1 text-xs text-gray-400 dark:text-gray-500">
            <IconMapPin size={12} stroke={1.75} aria-hidden="true" />
            <span>{item.location}</span>
          </div>
          <div className="mt-1.5">
            <Period start={item.period.start} end={item.period.end} />
          </div>
        </div>
      </div>

      {/* ── Séparateur ──────────────────────────────────────────────────── */}
      <div className="my-4 border-t border-gray-100 dark:border-gray-800" />

      {/* ── Description ─────────────────────────────────────────────────── */}
      <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-400">
        {item.description}
      </p>

      {/* ── Highlights ──────────────────────────────────────────────────── */}
      {item.highlights.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1.5" aria-label="Points clés">
          {item.highlights.slice(0, 4).map((h) => (
            <li key={h} className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300">
              <IconChevronRight
                size={14}
                stroke={2.5}
                className="mt-0.5 flex-shrink-0 text-violet-500 dark:text-violet-400"
                aria-hidden="true"
              />
              {h}
            </li>
          ))}
        </ul>
      )}

      {/* ── Stack ───────────────────────────────────────────────────────── */}
      {item.stack.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5" aria-label="Technologies">
          {item.stack.map((tech) => (
            <span
              key={tech}
              className="rounded-md border border-gray-200 bg-gray-50 px-2 py-0.5 text-xs font-medium text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
            >
              {tech}
            </span>
          ))}
        </div>
      )}
    </article>
  );
}
