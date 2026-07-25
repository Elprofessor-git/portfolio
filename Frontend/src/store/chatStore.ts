import { create }  from 'zustand';
import { persist } from 'zustand/middleware';
import type { PersistStorage, StorageValue } from 'zustand/middleware';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ChatMessageSource {
  title: string;
  slug:  string;
}

export interface ChatMessage {
  id:           string;
  role:         'user' | 'assistant' | 'system';
  content:      string;
  sources?:     ChatMessageSource[];
  isStreaming?: boolean;
  createdAt:    Date;
}

// ─── Store interface ──────────────────────────────────────────────────────────

interface ChatState {
  isOpen:         boolean;
  isMinimized:    boolean;
  messages:       ChatMessage[];
  isLoading:      boolean;
  sessionId:      string;
  inputValue:     string;
  historyLoaded:  boolean;

  // Cycle de vie du widget
  openChat(initialMessage?: string): void;
  closeChat(): void;
  minimizeChat(): void;
  maximizeChat(): void;

  // Messages
  addMessage(msg: Omit<ChatMessage, 'id' | 'createdAt'>): void;
  updateLastMessage(content: string): void;
  clearStreamingFlag(): void;
  appendSource(source: ChatMessageSource): void;
  clearMessages(): void;
  loadHistory(messages: ChatMessage[]): void;
  switchSession(sessionId: string, messages: ChatMessage[]): void;

  // Utilitaires
  setLoading(loading: boolean): void;
  setInput(value: string): void;
}

// ─── Persisted slice ──────────────────────────────────────────────────────────

type PersistedChatState = Pick<ChatState, 'messages' | 'sessionId'>;

// ─── sessionStorage adapter ───────────────────────────────────────────────────
//
// Falls back to an in-memory Map when sessionStorage is unavailable (SSR,
// private-browsing lock-down, storage quota exceeded).

function buildStorage(): PersistStorage<PersistedChatState> {
  let mem: Map<string, string> | null = null;

  function trySessionStorage(): Storage | null {
    try {
      sessionStorage.setItem('__chat_probe__', '1');
      sessionStorage.removeItem('__chat_probe__');
      return sessionStorage;
    } catch {
      return null;
    }
  }

  function rawGet(key: string): string | null {
    const ss = trySessionStorage();
    if (ss) return ss.getItem(key);
    return mem?.get(key) ?? null;
  }

  function rawSet(key: string, value: string): void {
    const ss = trySessionStorage();
    if (ss) { ss.setItem(key, value); return; }
    (mem ??= new Map()).set(key, value);
  }

  function rawRemove(key: string): void {
    const ss = trySessionStorage();
    if (ss) { ss.removeItem(key); return; }
    mem?.delete(key);
  }

  return {
    getItem(name): StorageValue<PersistedChatState> | null {
      const raw = rawGet(name);
      if (!raw) return null;
      try {
        const parsed = JSON.parse(raw) as StorageValue<PersistedChatState>;
        if (parsed.state?.messages) {
          parsed.state.messages = parsed.state.messages.map((m) => ({
            ...m,
            createdAt:   new Date(m.createdAt as unknown as string),
            isStreaming: false,
          }));
        }
        return parsed;
      } catch {
        return null;
      }
    },

    setItem(name, value): void {
      rawSet(name, JSON.stringify(value));
    },

    removeItem(name): void {
      rawRemove(name);
    },
  };
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const useChatStore = create<ChatState>()(
  persist(
    (set) => ({
      isOpen:        false,
      isMinimized:   false,
      messages:      [],
      isLoading:     false,
      sessionId:     typeof window !== 'undefined' ? crypto.randomUUID() : '',
      inputValue:    '',
      historyLoaded: false,

      // ── Cycle de vie ────────────────────────────────────────────────────────

      openChat: (initialMessage) =>
        set({
          isOpen:      true,
          isMinimized: false,
          ...(initialMessage !== undefined ? { inputValue: initialMessage } : {}),
        }),

      closeChat:    () => set({ isOpen: false, isMinimized: false }),
      minimizeChat: () => set({ isMinimized: true }),
      maximizeChat: () => set({ isMinimized: false }),

      // ── Messages ─────────────────────────────────────────────────────────────

      addMessage: (msg) =>
        set((s) => {
          const next = [
            ...s.messages,
            { ...msg, id: crypto.randomUUID(), createdAt: new Date() },
          ];
          return { messages: next.length > 50 ? next.slice(-50) : next };
        }),

      updateLastMessage: (content) =>
        set((s) => {
          const msgs    = [...s.messages];
          const lastIdx = msgs.length - 1;
          if (lastIdx < 0 || msgs[lastIdx].role !== 'assistant') return {};
          msgs[lastIdx] = { ...msgs[lastIdx], content };
          return { messages: msgs };
        }),

      clearStreamingFlag: () =>
        set((s) => ({
          messages: s.messages.map((m) =>
            m.isStreaming ? { ...m, isStreaming: false } : m,
          ),
        })),

      appendSource: (source) =>
        set((s) => {
          const msgs    = [...s.messages];
          const lastIdx = msgs.length - 1;
          if (lastIdx < 0 || msgs[lastIdx].role !== 'assistant') return {};
          const last    = msgs[lastIdx];
          msgs[lastIdx] = { ...last, sources: [...(last.sources ?? []), source] };
          return { messages: msgs };
        }),

      // Generates a new sessionId so the cleared conversation isn't reloaded from DB
      clearMessages: () => set({
        messages:      [],
        sessionId:     typeof window !== 'undefined' ? crypto.randomUUID() : '',
        historyLoaded: true,   // new session — nothing to load
      }),

      loadHistory: (msgs) => set({ messages: msgs, historyLoaded: true }),

      switchSession: (sessionId, msgs) => set({
        sessionId,
        messages:      msgs,
        historyLoaded: true,
        inputValue:    '',
        isLoading:     false,
      }),

      // ── Utilitaires ──────────────────────────────────────────────────────────

      setLoading: (loading) => set({ isLoading: loading }),
      setInput:   (value)   => set({ inputValue: value }),
    }),
    {
      name:       'chat-session',
      storage:    buildStorage(),
      partialize: (state): PersistedChatState => ({
        messages:  state.messages,
        sessionId: state.sessionId,
      }),
    },
  ),
);
