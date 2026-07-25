'use client';

import Link     from 'next/link';
import Markdown from 'react-markdown';
import { IconAlertTriangle, IconRobot } from '@tabler/icons-react';
import type { Components }              from 'react-markdown';
import type { ChatMessage }             from '@/store/chatStore';

// ─── Markdown component overrides ─────────────────────────────────────────────

const mdComponents: Components = {
  p:      ({ children }) => <p className="mb-2 last:mb-0 leading-relaxed">{children}</p>,
  strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
  em:     ({ children }) => <em className="italic">{children}</em>,
  ul:     ({ children }) => <ul className="mb-2 ml-4 list-disc space-y-0.5">{children}</ul>,
  ol:     ({ children }) => <ol className="mb-2 ml-4 list-decimal space-y-0.5">{children}</ol>,
  li:     ({ children }) => <li>{children}</li>,

  // Inline code
  code:   ({ children, className }) => {
    if (className) {
      // Block code — inside <pre>
      return (
        <code className={`block font-mono text-[13px] text-slate-100 ${className}`}>
          {children}
        </code>
      );
    }
    return (
      <code className="rounded bg-slate-200/70 px-1 py-0.5 font-mono text-[13px] dark:bg-slate-700/70">
        {children}
      </code>
    );
  },

  // Block code container
  pre: ({ children }) => (
    <pre className="my-2 overflow-x-auto rounded-lg bg-slate-900 p-3.5 text-[13px]">
      {children}
    </pre>
  ),
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function Timestamp({ date }: { date: Date }) {
  const label = date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  return (
    <span
      className="
        absolute -bottom-5 right-0
        text-[10px] text-gray-400
        opacity-0 transition-opacity duration-150
        group-hover:opacity-100
      "
      aria-label={`Envoyé à ${label}`}
    >
      {label}
    </span>
  );
}

function StreamingCursor() {
  return (
    <span
      aria-hidden="true"
      className="
        ml-0.5 inline-block h-[1em] w-[2px]
        translate-y-[1px] bg-current
        animate-cursor-blink
      "
    />
  );
}

function SourcePills({ sources }: { sources: NonNullable<ChatMessage['sources']> }) {
  return (
    <div className="mt-2 border-t border-gray-200/60 pt-2 dark:border-gray-700/60">
      <p className="mb-1.5 text-[10px] font-medium uppercase tracking-wider text-gray-400">
        Sources utilisées
      </p>
      <div className="flex flex-wrap gap-1.5">
        {sources.map((src) => (
          <Link
            key={src.slug}
            href={`/projects/${src.slug}`}
            className="
              inline-flex items-center gap-1
              rounded-full border border-indigo-200/60 bg-indigo-50/80
              px-2.5 py-0.5 text-[11px] font-medium text-indigo-700
              transition-colors hover:border-indigo-300 hover:bg-indigo-100
              dark:border-indigo-800/60 dark:bg-indigo-950/60
              dark:text-indigo-300 dark:hover:bg-indigo-900/60
            "
          >
            → {src.title}
          </Link>
        ))}
      </div>
    </div>
  );
}

// ─── Bubble variants ──────────────────────────────────────────────────────────

function UserBubble({ message }: { message: ChatMessage }) {
  return (
    <div className="flex justify-end">
      <div className="relative group max-w-[85%]">
        <div
          className="
            rounded-2xl rounded-br-sm
            bg-indigo-600 px-3.5 py-2.5
            text-sm leading-relaxed text-white
          "
        >
          {message.content}
        </div>
        <Timestamp date={message.createdAt} />
      </div>
    </div>
  );
}

function AssistantBubble({ message }: { message: ChatMessage }) {
  const hasSources = !message.isStreaming && message.sources && message.sources.length > 0;

  return (
    <div className="flex items-start gap-2.5">
      {/* Avatar */}
      <div
        aria-hidden="true"
        className="
          mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center
          rounded-full bg-teal-500/15 text-teal-600
          dark:bg-teal-400/15 dark:text-teal-400
        "
      >
        <IconRobot size={15} stroke={1.75} />
      </div>

      {/* Bubble */}
      <div className="max-w-[85%]">
        <div
          className="
            rounded-2xl rounded-bl-sm
            bg-gray-100 px-3.5 py-2.5
            text-sm text-gray-800
            dark:bg-gray-800 dark:text-gray-200
          "
        >
          {message.content ? (
            <Markdown components={mdComponents}>{message.content}</Markdown>
          ) : (
            // Placeholder avant le premier token
            <span className="text-gray-400 dark:text-gray-500">…</span>
          )}
          {message.isStreaming && <StreamingCursor />}
        </div>

        {hasSources && <SourcePills sources={message.sources!} />}
      </div>
    </div>
  );
}

function SystemBubble({ message }: { message: ChatMessage }) {
  return (
    <div className="flex justify-center">
      <div
        role="alert"
        className="
          inline-flex items-center gap-2
          rounded-xl border border-amber-200 bg-amber-50
          px-3.5 py-2 text-sm text-amber-800
          dark:border-amber-800/40 dark:bg-amber-950/40 dark:text-amber-300
        "
      >
        <IconAlertTriangle size={15} className="shrink-0" />
        {message.content}
      </div>
    </div>
  );
}

// ─── MessageBubble ────────────────────────────────────────────────────────────

export default function MessageBubble({ message }: { message: ChatMessage }) {
  if (message.role === 'user')      return <UserBubble      message={message} />;
  if (message.role === 'assistant') return <AssistantBubble message={message} />;
  return                                   <SystemBubble    message={message} />;
}
