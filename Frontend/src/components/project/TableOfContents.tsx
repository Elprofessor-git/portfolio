'use client';

import { useEffect, useRef, useState } from 'react';
import { IconList } from '@tabler/icons-react';
import type { Heading } from '@/types/project';

// ─── Types ────────────────────────────────────────────────────────────────────

interface TableOfContentsProps {
  headings: Heading[];
}

// ─── Composant ────────────────────────────────────────────────────────────────

export default function TableOfContents({ headings }: TableOfContentsProps) {
  const [activeId, setActiveId] = useState<string>(headings[0]?.id ?? '');
  const visibleRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (headings.length < 2) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            visibleRef.current.add(entry.target.id);
          } else {
            visibleRef.current.delete(entry.target.id);
          }
        });

        // Heading actif = premier dans l'ordre du document parmi les visibles
        const first = headings.find((h) => visibleRef.current.has(h.id));
        if (first) setActiveId(first.id);
      },
      { rootMargin: '-20% 0% -70% 0%', threshold: 0 },
    );

    headings.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [headings]);

  if (headings.length < 2) return null;

  return (
    <aside className="hidden lg:block sticky top-24">
      <nav aria-label="Table des matières" className="text-sm">

        {/* ── Titre ──────────────────────────────────────────────────────── */}
        <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500">
          <IconList size={14} aria-hidden />
          Sur cette page
        </p>

        {/* ── Liste des headings ─────────────────────────────────────────── */}
        <ol className="space-y-0.5 border-l border-gray-200 dark:border-gray-800">
          {headings.map(({ id, text, level }) => {
            const isActive = id === activeId;

            return (
              <li
                key={id}
                className={`
                  -ml-px border-l-2 transition-colors duration-200
                  ${isActive ? 'border-indigo-500' : 'border-transparent'}
                  ${level === 3 ? 'pl-7' : 'pl-3'}
                `}
              >
                <a
                  href={`#${id}`}
                  aria-current={isActive ? 'location' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById(id)?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'start',
                    });
                    history.pushState(null, '', `#${id}`);
                  }}
                  className={`
                    block py-1 leading-snug transition-colors duration-150
                    rounded focus-visible:outline-none focus-visible:ring-2
                    focus-visible:ring-indigo-500 focus-visible:ring-offset-1
                    ${level === 3 ? 'text-xs' : 'text-[0.8125rem]'}
                    ${isActive
                      ? 'font-medium text-indigo-600 dark:text-indigo-400'
                      : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200'
                    }
                  `}
                >
                  {text}
                </a>
              </li>
            );
          })}
        </ol>

        {/* ── Retour haut de page ────────────────────────────────────────── */}
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="mt-5 flex items-center gap-1.5 text-xs text-gray-400 transition-colors hover:text-gray-600 dark:hover:text-gray-300 focus-visible:outline-none"
        >
          ↑ Haut de page
        </a>
      </nav>
    </aside>
  );
}
