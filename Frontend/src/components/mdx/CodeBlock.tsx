'use client';

import React, { useRef, useState } from 'react';
import { IconCopy, IconCheck } from '@tabler/icons-react';

// ─── Types ────────────────────────────────────────────────────────────────────

interface CodeBlockProps {
  children: React.ReactNode;
  className?: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function extractLanguage(className = ''): string {
  return className.match(/language-(\w+)/)?.[1] ?? '';
}

const LANG_LABELS: Record<string, string> = {
  ts: 'TypeScript', tsx: 'TSX', js: 'JavaScript', jsx: 'JSX',
  py: 'Python', python: 'Python', rs: 'Rust', go: 'Go',
  sh: 'Shell', bash: 'Bash', zsh: 'Zsh',
  json: 'JSON', yaml: 'YAML', yml: 'YAML',
  css: 'CSS', html: 'HTML', sql: 'SQL', md: 'Markdown', mdx: 'MDX',
};

function langLabel(lang: string): string {
  return LANG_LABELS[lang] ?? lang.toUpperCase();
}

// ─── Composant ────────────────────────────────────────────────────────────────

export default function CodeBlock({ children }: CodeBlockProps) {
  const preRef  = useRef<HTMLPreElement>(null);
  const [copied, setCopied] = useState(false);

  const codeEl = React.Children.toArray(children).find(
    (child): child is React.ReactElement =>
      React.isValidElement(child) && child.type === 'code',
  ) as React.ReactElement<{ className?: string }> | undefined;

  const lang = extractLanguage(codeEl?.props?.className);

  async function handleCopy() {
    const text = preRef.current?.querySelector('code')?.textContent ?? '';
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API non disponible (contexte non-sécurisé)
    }
  }

  return (
    <div className="group relative my-6 overflow-hidden rounded-xl border border-slate-700 bg-slate-900 shadow-lg">

      {/* ── Barre supérieure ─────────────────────────────────────────────── */}
      <div className="flex items-center justify-between border-b border-slate-700 bg-slate-800/60 px-4 py-2">
        {lang ? (
          <span className="font-[family-name:var(--font-jetbrains-mono)] text-xs font-semibold text-slate-400">
            {langLabel(lang)}
          </span>
        ) : (
          <span />
        )}

        <button
          onClick={handleCopy}
          aria-label={copied ? 'Copié !' : 'Copier le code'}
          className={`
            flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium
            transition-all duration-200
            ${copied
              ? 'bg-emerald-500/20 text-emerald-400'
              : 'text-slate-400 hover:bg-slate-700 hover:text-slate-200'
            }
          `}
        >
          {copied ? (
            <>
              <IconCheck size={14} aria-hidden />
              Copié !
            </>
          ) : (
            <>
              <IconCopy size={14} aria-hidden />
              Copier
            </>
          )}
        </button>
      </div>

      {/* ── Code ─────────────────────────────────────────────────────────── */}
      <pre
        ref={preRef}
        className="overflow-x-auto p-5 text-sm leading-relaxed font-[family-name:var(--font-jetbrains-mono)]"
      >
        {children}
      </pre>
    </div>
  );
}
