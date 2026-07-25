'use client';

import { useCallback, useRef }  from 'react';
import { useChatStore }          from '@/store/chatStore';
import type { ChatMessageSource } from '@/store/chatStore';
import { saveSession }           from '@/lib/chatHistory';

// ─── Types SSE ────────────────────────────────────────────────────────────────

type SSEPayload =
  | { type: 'token';   token:   string             }
  | { type: 'sources'; sources: ChatMessageSource[] }
  | { type: 'done'                                  }
  | { type: 'error';   message: string             };

type ProxyError = { message: string };

// ─── Helpers ──────────────────────────────────────────────────────────────────

function clearStreamingFlag(): void {
  useChatStore.setState((s) => {
    const msgs = [...s.messages];
    const last = msgs.length - 1;
    if (last >= 0 && msgs[last].role === 'assistant') {
      msgs[last] = { ...msgs[last], isStreaming: false };
    }
    return { messages: msgs };
  });
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useChat() {
  const isLoading = useChatStore((s) => s.isLoading);
  const abortRef  = useRef<AbortController | null>(null);

  // ── Annulation ──────────────────────────────────────────────────────────────

  const abortStream = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
  }, []);

  // ── Envoi ───────────────────────────────────────────────────────────────────

  const sendMessage = useCallback(async (query: string) => {
    const store = useChatStore.getState();
    if (!query.trim() || store.isLoading) return;

    // Snapshot before adding new messages so history = previous turns only
    const history = store.messages.slice(-6);

    // 2. Message utilisateur
    store.addMessage({ role: 'user', content: query });
    // 3. Placeholder assistant en cours de streaming
    store.addMessage({ role: 'assistant', content: '', isStreaming: true });
    // 4. Loader
    store.setLoading(true);

    // Save session immediately — appears in history panel before the response arrives
    {
      const { messages: nowMsgs, sessionId: nowSid } = useChatStore.getState();
      const firstUser  = nowMsgs.find((m) => m.role === 'user');
      const userCount  = nowMsgs.filter((m) => m.role === 'user').length;
      if (firstUser) saveSession(nowSid, firstUser.content, userCount);
    }

    const controller = new AbortController();
    abortRef.current = controller;

    let accumulated = '';

    try {
      // 5. Fetch vers le proxy SSE
      const response = await fetch('/api/chat', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          query,
          sessionId: store.sessionId,
          history,
        }),
        signal: controller.signal,
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      if (!response.body) throw new Error('Réponse vide du serveur');

      // 6. Lecture du stream
      const reader  = response.body.getReader();
      const decoder = new TextDecoder();
      let   buffer  = '';
      let   currentEvent = '';

      // Label pour pouvoir breaker depuis le for imbriqué
      stream: while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          // Ligne event — mémorise pour interpréter le data suivant
          if (line.startsWith('event: ')) {
            currentEvent = line.slice(7).trim();
            continue;
          }

          // Ligne vide = fin d'événement SSE
          if (line === '') {
            currentEvent = '';
            continue;
          }

          if (!line.startsWith('data: ')) continue;

          const raw = line.slice(6);

          // Erreurs renvoyées par le proxy Next.js (event: error | timeout)
          if (currentEvent === 'error' || currentEvent === 'timeout') {
            const err = JSON.parse(raw) as ProxyError;
            throw new Error(err.message);
          }

          // Parse le payload JSON
          let data: SSEPayload;
          try {
            data = JSON.parse(raw) as SSEPayload;
          } catch {
            continue; // chunk malformé — on ignore
          }

          if (data.type === 'token') {
            accumulated += data.token;
            useChatStore.getState().updateLastMessage(accumulated);
          } else if (data.type === 'sources') {
            data.sources.forEach((src) =>
              useChatStore.getState().appendSource(src),
            );
          } else if (data.type === 'done') {
            break stream;
          } else if (data.type === 'error') {
            throw new Error(data.message);
          }

          currentEvent = '';
        }
      }
    } catch (err) {
      // Annulation volontaire — pas d'affichage d'erreur
      if (err instanceof Error && err.name === 'AbortError') return;

      useChatStore.getState().updateLastMessage(
        err instanceof Error
          ? err.message
          : 'Une erreur est survenue. Réessaie dans un instant.',
      );
    } finally {
      // 7. Retire le flag isStreaming du dernier message
      clearStreamingFlag();
      abortRef.current = null;
      // 8. Fin du loader
      useChatStore.getState().setLoading(false);

      // 9. Met à jour l'index localStorage avec la preview — uniquement si réponse reçue
      if (accumulated) {
        const { messages: finalMsgs, sessionId: finalSid } = useChatStore.getState();
        const firstUser  = finalMsgs.find((m) => m.role === 'user');
        const userCount  = finalMsgs.filter((m) => m.role === 'user').length;
        if (firstUser) {
          saveSession(finalSid, firstUser.content, userCount, accumulated.slice(0, 120));
        }
      }
    }
  }, []); // getState() dans le callback — pas de risque de closure périmée

  return { sendMessage, abortStream, isLoading };
}
