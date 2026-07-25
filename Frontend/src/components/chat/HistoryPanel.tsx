'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  IconArrowLeft,
  IconLoader2,
  IconMessageOff,
  IconTrash,
} from '@tabler/icons-react';
import { getSessions, deleteSession }  from '@/lib/chatHistory';
import type { SessionSummary }          from '@/lib/chatHistory';
import { useChatStore }                 from '@/store/chatStore';
import type { ChatMessage }             from '@/store/chatStore';

// ─── Types ────────────────────────────────────────────────────────────────────

interface HistoryEntry {
  id:         string;
  query:      string;
  response:   string | null;
  created_at: string;
  sources:    string[];
}

// ─── Date helper ──────────────────────────────────────────────────────────────

function formatRelativeDate(isoDate: string): string {
  const date  = new Date(isoDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const yesterday = new Date(today.getTime() - 86_400_000);
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  if (d.getTime() === today.getTime())     return "Aujourd'hui";
  if (d.getTime() === yesterday.getTime()) return 'Hier';

  return date.toLocaleDateString('fr-FR', {
    weekday: 'short',
    day:     'numeric',
    month:   'long',
  });
}

// ─── HistoryPanel ─────────────────────────────────────────────────────────────

interface HistoryPanelProps {
  isOpen:  boolean;
  onClose: () => void;
}

export default function HistoryPanel({ isOpen, onClose }: HistoryPanelProps) {
  const [sessions,  setSessions]  = useState<SessionSummary[]>([]);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const switchSession = useChatStore((s) => s.switchSession);

  // Refresh list every time the panel opens
  useEffect(() => {
    if (isOpen) setSessions(getSessions());
  }, [isOpen]);

  // ── Load session ────────────────────────────────────────────────────────────

  const handleLoad = useCallback(async (sessionId: string) => {
    if (loadingId) return;
    setLoadingId(sessionId);
    try {
      const res = await fetch(`/api/chat/history/${encodeURIComponent(sessionId)}`);
      if (!res.ok) throw new Error('fetch failed');
      const entries = await res.json() as HistoryEntry[];

      const msgs: ChatMessage[] = entries
        .slice()
        .reverse()                                  // API returns newest-first
        .flatMap((entry): ChatMessage[] => {
          const pair: ChatMessage[] = [{
            id:        `${entry.id}-user`,
            role:      'user',
            content:   entry.query,
            createdAt: new Date(entry.created_at),
          }];
          if (entry.response) {
            pair.push({
              id:        `${entry.id}-assistant`,
              role:      'assistant',
              content:   entry.response,
              sources:   entry.sources.map((slug) => ({ title: slug, slug })),
              createdAt: new Date(entry.created_at),
            });
          }
          return pair;
        });

      switchSession(sessionId, msgs);
      onClose();
    } catch {
      // silently fail — panel stays open
    } finally {
      setLoadingId(null);
    }
  }, [loadingId, switchSession, onClose]);

  // ── Delete session ──────────────────────────────────────────────────────────

  const handleDelete = useCallback((
    sessionId: string,
    e: React.MouseEvent | React.TouchEvent,
  ) => {
    e.stopPropagation();
    deleteSession(sessionId);
    setSessions((prev) => prev.filter((s) => s.sessionId !== sessionId));
  }, []);

  // ── Touch swipe (swipe left → delete) ──────────────────────────────────────

  const touchStartX = useRef<number>(0);
  const touchingId  = useRef<string | null>(null);

  const onTouchStart = (sessionId: string, e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchingId.current  = sessionId;
  };

  const onTouchEnd = (sessionId: string, e: React.TouchEvent) => {
    if (touchingId.current !== sessionId) return;
    if (e.changedTouches[0].clientX - touchStartX.current < -80) {
      handleDelete(sessionId, e);
    }
    touchingId.current = null;
  };

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div
      aria-hidden={!isOpen}
      className={`
        absolute inset-0 z-10 flex flex-col
        bg-white dark:bg-gray-900
        transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      `}
    >
      {/* ── Header ────────────────────────────────────────────────────── */}
      <div className="flex shrink-0 items-center gap-2 border-b border-gray-100 px-3 py-3 dark:border-gray-800">
        <button
          type="button"
          onClick={onClose}
          aria-label="Retour au chat"
          className="rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-gray-800 dark:hover:text-white"
        >
          <IconArrowLeft size={18} />
        </button>
        <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
          Conversations
        </h2>
      </div>

      {/* ── List ──────────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto">
        {sessions.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
            <IconMessageOff size={32} stroke={1.5} className="text-gray-300 dark:text-gray-600" />
            <p className="text-sm text-gray-400">Aucune conversation précédente</p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-100 dark:divide-gray-800">
            {sessions.map((session) => (
              <li
                key={session.sessionId}
                onTouchStart={(e) => onTouchStart(session.sessionId, e)}
                onTouchEnd={(e)   => onTouchEnd(session.sessionId, e)}
              >
                <div className="group flex items-start gap-2 px-4 py-3">
                  {/* ── Text — clickable load area ─── */}
                  <button
                    type="button"
                    onClick={() => handleLoad(session.sessionId)}
                    disabled={!!loadingId}
                    className="min-w-0 flex-1 text-left transition-opacity disabled:opacity-60"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-medium uppercase tracking-wide text-gray-400">
                        {formatRelativeDate(session.lastActivity)}
                      </span>
                      <span className="shrink-0 rounded-full bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400">
                        {session.messageCount}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-sm font-medium text-gray-800 dark:text-gray-200">
                      {session.firstMessage}
                    </p>
                    {session.preview && (
                      <p className="mt-0.5 truncate text-xs text-gray-500 dark:text-gray-400">
                        {session.preview}
                      </p>
                    )}
                  </button>

                  {/* ── Actions ─────────────────────── */}
                  <div className="flex shrink-0 items-start pt-0.5">
                    {loadingId === session.sessionId ? (
                      <IconLoader2
                        size={15}
                        className="mt-1 animate-spin text-indigo-500"
                      />
                    ) : (
                      <button
                        type="button"
                        aria-label="Supprimer cette conversation"
                        onClick={(e) => handleDelete(session.sessionId, e)}
                        className="rounded p-1 text-gray-300 opacity-0 transition-all group-hover:opacity-100 hover:text-red-500 dark:text-gray-600"
                      >
                        <IconTrash size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
