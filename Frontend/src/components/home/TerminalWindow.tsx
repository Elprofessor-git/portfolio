'use client';

// Composant séparé pour être chargé en lazy (ssr:false) dans HeroSection.
// Le terminal est purement décoratif (aria-hidden) : il ne doit pas bloquer
// le chemin critique de rendu ni peser sur le TBT de la home.

import { useEffect, useState } from 'react';

// ─── Données du terminal ──────────────────────────────────────────────────────

type Seg = { t: string; c: string };
type Line = Seg[];

/* eslint-disable no-multi-spaces */
const CODE: Line[] = [
  [{ t: '# portfolio/api/chat.py', c: 'text-gray-500' }],
  [],
  [
    { t: 'from ', c: 'text-pink-400' }, { t: 'fastapi', c: 'text-gray-200' },
    { t: ' import ', c: 'text-pink-400' }, { t: 'FastAPI', c: 'text-green-400' },
  ],
  [
    { t: 'from ', c: 'text-pink-400' }, { t: 'pgvector', c: 'text-gray-200' },
    { t: ' import ', c: 'text-pink-400' }, { t: 'Vector', c: 'text-green-400' },
  ],
  [],
  [
    { t: 'app', c: 'text-gray-200' }, { t: ' = ', c: 'text-pink-400' },
    { t: 'FastAPI', c: 'text-green-400' }, { t: '()', c: 'text-gray-200' },
  ],
  [],
  [
    { t: '@app', c: 'text-yellow-400' }, { t: '.post(', c: 'text-gray-200' },
    { t: '"/chat"', c: 'text-amber-300' }, { t: ')', c: 'text-gray-200' },
  ],
  [
    { t: 'async ', c: 'text-pink-400' }, { t: 'def ', c: 'text-blue-400' },
    { t: 'chat', c: 'text-yellow-300' }, { t: '(q: ', c: 'text-gray-200' },
    { t: 'Query', c: 'text-green-400' }, { t: '):', c: 'text-gray-200' },
  ],
  [{ t: '    ', c: '' }, { t: '# similarity search via pgvector', c: 'text-gray-500' }],
  [
    { t: '    vec ', c: 'text-gray-200' }, { t: '= await ', c: 'text-pink-400' },
    { t: 'embed', c: 'text-yellow-300' }, { t: '(q.message)', c: 'text-gray-200' },
  ],
  [
    { t: '    docs ', c: 'text-gray-200' }, { t: '= await ', c: 'text-pink-400' },
    { t: 'db', c: 'text-gray-200' }, { t: '.fetch(', c: 'text-gray-200' },
  ],
  [
    { t: '        ', c: '' },
    { t: '"SELECT content FROM projects"', c: 'text-amber-300' },
  ],
  [
    { t: '        ', c: '' },
    { t: '"ORDER BY embedding <=> $1 LIMIT ', c: 'text-amber-300' },
    { t: '4', c: 'text-purple-300' },
    { t: '"', c: 'text-amber-300' },
    { t: ', vec)', c: 'text-gray-200' },
  ],
  [
    { t: '    ', c: '' }, { t: 'return await ', c: 'text-pink-400' },
    { t: 'llm', c: 'text-gray-200' }, { t: '.answer(q, docs)', c: 'text-gray-200' },
  ],
];
/* eslint-enable no-multi-spaces */

// ─── Composant ────────────────────────────────────────────────────────────────

export default function TerminalWindow() {
  const [shownLines, setShownLines] = useState(0);

  // Révèle les lignes une par une — démarre après 800 ms pour ne pas
  // interférer avec TTI (Lighthouse attend 5 s de calme sur le main thread).
  useEffect(() => {
    if (shownLines >= CODE.length) return;

    // Premier appel : délai 800 ms ; suivants : 110 ms/ligne
    const delay = shownLines === 0 ? 800 : 110;
    const timer = setTimeout(() => setShownLines((n) => n + 1), delay);
    return () => clearTimeout(timer);
  }, [shownLines]);

  return (
    <div
      className="w-full overflow-hidden rounded-2xl border border-gray-800 bg-gray-950 shadow-2xl shadow-indigo-950/30"
      aria-hidden="true"
    >
      {/* Barre de titre */}
      <div className="flex items-center gap-1.5 border-b border-gray-800 bg-gray-900 px-4 py-3">
        <span className="h-3 w-3 rounded-full bg-red-500/80"    />
        <span className="h-3 w-3 rounded-full bg-yellow-500/80" />
        <span className="h-3 w-3 rounded-full bg-green-500/80"  />
        <span className="ml-4 flex items-center gap-1.5 rounded-md bg-gray-800 px-3 py-0.5 text-xs text-gray-400">
          <svg viewBox="0 0 16 16" fill="currentColor" className="h-3 w-3 text-yellow-400" aria-hidden="true">
            <path d="M2 1.75C2 .784 2.784 0 3.75 0h5.586c.464 0 .909.184 1.237.513l2.914 2.914c.329.328.513.773.513 1.237v9.586A1.75 1.75 0 0 1 12.25 16h-8.5A1.75 1.75 0 0 1 2 14.25Zm1.75-.25a.25.25 0 0 0-.25.25v12.5c0 .138.112.25.25.25h8.5a.25.25 0 0 0 .25-.25V6h-2.75A1.75 1.75 0 0 1 8 4.25V1.5Zm6.75.062V4.25c0 .138.112.25.25.25h2.688Z" />
          </svg>
          chat.py
        </span>
      </div>

      {/* Code */}
      <div className="overflow-x-auto p-5 font-mono text-[13px] leading-6">
        {CODE.slice(0, shownLines).map((line, lineIdx) => (
          <div key={lineIdx} className="flex animate-line-appear gap-4">
            <span className="w-5 shrink-0 select-none text-right text-gray-600">{lineIdx + 1}</span>
            <span>
              {line.length === 0 ? (
                <span>&nbsp;</span>
              ) : (
                line.map((seg, segIdx) => (
                  <span key={segIdx} className={seg.c}>{seg.t}</span>
                ))
              )}
              {lineIdx === shownLines - 1 && shownLines < CODE.length && (
                <span className="animate-cursor-blink text-green-400">▋</span>
              )}
            </span>
          </div>
        ))}
        {shownLines === CODE.length && (
          <div className="flex gap-4">
            <span className="w-5 shrink-0 select-none text-right text-gray-600">{CODE.length + 1}</span>
            <span className="animate-cursor-blink text-green-400">▋</span>
          </div>
        )}
      </div>

      {/* Barre de statut */}
      <div className="flex items-center justify-between border-t border-gray-800 bg-indigo-950/30 px-4 py-1.5 text-[10px] text-gray-500">
        <span className="flex items-center gap-3">
          <span className="text-indigo-400">Python</span>
          <span>UTF-8</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
          FastAPI · pgvector · RAG
        </span>
      </div>
    </div>
  );
}
