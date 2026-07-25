'use client';

import { useEffect, useState } from 'react';
import { useChatStore }        from '@/store/chatStore';
import type { ChatMessage }    from '@/store/chatStore';

// ─── Types ────────────────────────────────────────────────────────────────────

interface HistoryEntry {
  id:           string;
  query:        string;
  response:     string | null;
  created_at:   string;
  sources:      string[];  // stored as slugs by the log endpoint
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useChatHistory(): { isLoadingHistory: boolean } {
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  // Subscribe only to sessionId so the effect re-runs if the session changes.
  // messages and historyLoaded are read via getState() to avoid subscribing.
  const sessionId = useChatStore((s) => s.sessionId);

  useEffect(() => {
    const { messages, historyLoaded } = useChatStore.getState();

    // sessionStorage already has messages, or we already loaded this session
    if (historyLoaded || messages.length > 0 || !sessionId) return;

    let cancelled = false;
    setIsLoadingHistory(true);

    fetch(`/api/chat/history/${encodeURIComponent(sessionId)}`)
      .then((res) => {
        if (!res.ok) return [] as HistoryEntry[];
        return res.json() as Promise<HistoryEntry[]>;
      })
      .then((entries) => {
        if (cancelled) return;

        if (entries.length === 0) {
          // No prior history — mark loaded to skip future fetches this session
          useChatStore.getState().loadHistory([]);
          return;
        }

        // API returns newest-first — reverse to chronological order
        const msgs: ChatMessage[] = entries
          .slice()
          .reverse()
          .flatMap((entry): ChatMessage[] => {
            const pair: ChatMessage[] = [
              {
                id:        `${entry.id}-user`,
                role:      'user',
                content:   entry.query,
                createdAt: new Date(entry.created_at),
              },
            ];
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

        useChatStore.getState().loadHistory(msgs);
      })
      .catch(() => {
        // Silently fail — mark loaded to avoid a retry loop
        if (!cancelled) useChatStore.getState().loadHistory([]);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingHistory(false);
      });

    return () => { cancelled = true; };
  }, [sessionId]);

  return { isLoadingHistory };
}
