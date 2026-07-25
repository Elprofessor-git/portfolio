'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  IconCheck,
  IconChevronUp,
  IconHistory,
  IconMinus,
  IconRobot,
  IconTrash,
  IconX,
} from '@tabler/icons-react';
import { useChatStore }    from '@/store/chatStore';
import { useChat }         from '@/hooks/useChat';
import { useChatHistory }  from '@/hooks/useChatHistory';
import MessageBubble       from './MessageBubble';
import ChatInput           from './ChatInput';
import HistoryPanel        from './HistoryPanel';
import SkeletonBubble      from './SkeletonBubble';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000';

// ─── TypingIndicator ──────────────────────────────────────────────────────────

function TypingIndicator() {
  return (
    <div className="flex items-start gap-2.5">
      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-500/15 text-teal-600 dark:bg-teal-400/15 dark:text-teal-400">
        <IconRobot size={15} stroke={1.75} aria-hidden="true" />
      </div>
      <div className="rounded-2xl rounded-bl-sm bg-gray-100 px-4 py-3 dark:bg-gray-800">
        <span className="flex gap-1" aria-label="En train de répondre…">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="h-1.5 w-1.5 animate-bounce rounded-full bg-gray-400"
              style={{ animationDelay: `${i * 150}ms` }}
            />
          ))}
        </span>
      </div>
    </div>
  );
}

// ─── ChatHeader ───────────────────────────────────────────────────────────────

interface ChatHeaderProps {
  isMinimized:    boolean;
  isOnline:       boolean;
  hasMessages:    boolean;
  confirmClear:   boolean;
  onMinimize:     () => void;
  onMaximize:     () => void;
  onClose:        () => void;
  onClear:        () => void;
  onOpenHistory:  () => void;
}

function ChatHeader({
  isMinimized, isOnline, hasMessages,
  confirmClear, onMinimize, onMaximize, onClose, onClear, onOpenHistory,
}: ChatHeaderProps) {
  return (
    <div className="flex shrink-0 items-center justify-between bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-3">
      {/* Avatar + titre */}
      <div className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20">
          <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 text-white" aria-hidden="true">
            <path d="M10 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM1.49 15.326a.78.78 0 0 1-.358-.442 3 3 0 0 1 4.308-3.516 6.484 6.484 0 0 0-1.905 3.959c-.023.222-.014.442.025.654a4.97 4.97 0 0 1-2.07-.655ZM16.44 15.98a4.97 4.97 0 0 0 2.07-.654.78.78 0 0 0 .357-.442 3 3 0 0 0-4.308-3.517 6.484 6.484 0 0 1 1.907 3.96 2.32 2.32 0 0 1-.026.654ZM18 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM5.304 16.19a.844.844 0 0 1-.277-.71 5 5 0 0 1 9.947 0 .843.843 0 0 1-.277.71A6.975 6.975 0 0 1 10 18a6.974 6.974 0 0 1-4.696-1.81Z" />
          </svg>
        </span>
        <div>
          <div className="flex items-center gap-1.5">
            <p className="text-sm font-semibold text-white">Assistant Portfolio</p>
            {/* Indicateur en ligne */}
            <span className="relative flex h-2 w-2">
              {isOnline && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-60" />
              )}
              <span className={`relative inline-flex h-2 w-2 rounded-full ${isOnline ? 'bg-green-400' : 'bg-gray-400'}`} />
            </span>
          </div>
          {!isMinimized && (
            <p className="text-[10px] text-indigo-200">Pose-moi des questions sur mes projets</p>
          )}
        </div>
      </div>

      {/* Boutons d'action */}
      <div className="flex items-center gap-0.5">
        {/* Historique — visible quand ouvert */}
        {!isMinimized && (
          <button
            type="button"
            onClick={onOpenHistory}
            title="Conversations précédentes"
            aria-label="Conversations précédentes"
            className="rounded-lg p-1.5 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
          >
            <IconHistory size={16} />
          </button>
        )}

        {/* Trash avec confirmation — visible uniquement quand ouvert et qu'il y a des messages */}
        {!isMinimized && hasMessages && (
          <button
            type="button"
            onClick={onClear}
            title={confirmClear ? 'Cliquer pour confirmer' : 'Effacer la conversation'}
            className={`
              flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium
              transition-all
              ${confirmClear
                ? 'bg-red-500/80 text-white'
                : 'text-white/70 hover:bg-white/10 hover:text-white'
              }
            `}
          >
            {confirmClear
              ? <><IconCheck size={13} /><span>Confirmer</span></>
              : <IconTrash size={14} />
            }
          </button>
        )}

        {/* Minimiser / maximiser */}
        <button
          type="button"
          onClick={isMinimized ? onMaximize : onMinimize}
          aria-label={isMinimized ? 'Agrandir' : 'Réduire'}
          className="rounded-lg p-1.5 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
        >
          {isMinimized ? <IconChevronUp size={16} /> : <IconMinus size={16} />}
        </button>

        {/* Fermer */}
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onClose(); }}
          aria-label="Fermer le chat"
          className="rounded-lg p-1.5 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
        >
          <IconX size={16} />
        </button>
      </div>
    </div>
  );
}

// ─── ChatWidget ───────────────────────────────────────────────────────────────

export default function ChatWidget() {
  const {
    isOpen, isMinimized,
    closeChat, minimizeChat, maximizeChat,
    messages, clearMessages,
  } = useChatStore();

  const { sendMessage, isLoading } = useChat();
  const { isLoadingHistory }       = useChatHistory();

  const [isOnline,          setIsOnline]          = useState(false);
  const [confirmClear,      setConfirmClear]       = useState(false);
  const [showHistoryPanel,  setShowHistoryPanel]   = useState(false);

  const confirmTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bottomRef       = useRef<HTMLDivElement>(null);

  // ── Online check ────────────────────────────────────────────────────────────

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3_000);

    fetch(`${API_BASE}/health`, { method: 'HEAD', signal: controller.signal })
      .then(() => setIsOnline(true))
      .catch(() => {})
      .finally(() => clearTimeout(timer));

    return () => { controller.abort(); clearTimeout(timer); };
  }, []);

  // ── Auto-scroll ─────────────────────────────────────────────────────────────
  // Deux effets distincts : smooth pour les nouveaux messages, auto pour le stream

  const lastContent = messages[messages.length - 1]?.content;

  useEffect(() => {
    if (!isOpen || isMinimized) return;
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isOpen, isMinimized]);

  useEffect(() => {
    if (!isOpen || isMinimized) return;
    bottomRef.current?.scrollIntoView({ behavior: 'auto' });
  }, [lastContent, isOpen, isMinimized]);

  // ── Clavier ─────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (isMinimized) maximizeChat();
      else closeChat();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, isMinimized, closeChat, maximizeChat]);

  // ── Nettoyage de l'état si le widget se ferme ────────────────────────────────

  useEffect(() => {
    if (!isOpen) {
      if (confirmTimerRef.current) clearTimeout(confirmTimerRef.current);
      setConfirmClear(false);
      setShowHistoryPanel(false);
    }
  }, [isOpen]);

  // ── Confirmation de suppression ──────────────────────────────────────────────

  const handleClear = useCallback(() => {
    if (!confirmClear) {
      setConfirmClear(true);
      confirmTimerRef.current = setTimeout(() => setConfirmClear(false), 3_000);
      return;
    }
    if (confirmTimerRef.current) clearTimeout(confirmTimerRef.current);
    clearMessages();
    setConfirmClear(false);
  }, [confirmClear, clearMessages]);

  // ── Derived state ────────────────────────────────────────────────────────────

  const lastMsg     = messages[messages.length - 1];
  // Pendant l'attente du premier token, on masque la bulle vide et on affiche
  // le TypingIndicator. Dès que du contenu arrive, on affiche la bulle.
  const showTyping  = isLoading && lastMsg?.role === 'assistant' && !lastMsg.content;
  const visibleMsgs = showTyping ? messages.slice(0, -1) : messages;

  // ── Props header partagés ───────────────────────────────────────────────────

  const headerProps: ChatHeaderProps = {
    isMinimized,
    isOnline,
    hasMessages:   messages.length > 0,
    confirmClear,
    onMinimize:    minimizeChat,
    onMaximize:    maximizeChat,
    onClose:       closeChat,
    onClear:       handleClear,
    onOpenHistory: () => setShowHistoryPanel((p) => !p),
  };

  // ── Minimisé : header seul (48 px) ──────────────────────────────────────────

  if (isMinimized) {
    return (
      <div
        role="dialog"
        aria-label="Assistant Portfolio (réduit) — cliquer pour agrandir"
        onClick={maximizeChat}
        className="
          fixed bottom-6 right-6 z-40
          w-full max-w-[380px]
          cursor-pointer overflow-hidden rounded-2xl
          shadow-lg shadow-indigo-500/20
          transition-shadow hover:shadow-xl hover:shadow-indigo-500/25
        "
      >
        <ChatHeader {...headerProps} />
      </div>
    );
  }

  // ── Ouvert : fenêtre complète ────────────────────────────────────────────────

  return (
    <>
      {/* Backdrop desktop (clic extérieur = fermeture) */}
      <div
        className="fixed inset-0 z-30 hidden lg:block"
        onClick={closeChat}
        aria-hidden="true"
      />

      {/* Backdrop mobile (fermeture par tap + flou) */}
      <div
        className="fixed inset-0 z-30 bg-black/20 backdrop-blur-sm lg:hidden"
        onClick={closeChat}
        aria-hidden="true"
      />

      {/* Fenêtre */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Assistant Portfolio"
        className="
          fixed z-40 flex flex-col overflow-hidden
          bg-white dark:bg-gray-900
          /* Mobile : plein écran */
          inset-0
          /* Desktop : popup positionné */
          lg:inset-auto lg:bottom-6 lg:right-6
          lg:h-[560px] lg:w-[380px]
          lg:rounded-2xl lg:border lg:border-gray-200 lg:shadow-2xl
          lg:dark:border-gray-700
        "
      >
        {/* ── History panel (absolute overlay, slides from left) ── */}
        <HistoryPanel
          isOpen={showHistoryPanel}
          onClose={() => setShowHistoryPanel(false)}
        />

        {/* ── Header ──────────────────────────────────────────────── */}
        <ChatHeader {...headerProps} />

        {/* ── Messages — slides right when history panel opens ──── */}
        <div
          className={`
            flex-1 overflow-y-auto
            transition-transform duration-300 ease-in-out
            ${showHistoryPanel ? 'translate-x-full' : 'translate-x-0'}
          `}
          aria-busy={isLoadingHistory}
        >
          <div className="flex flex-col gap-3 p-4">

            {isLoadingHistory
              ? <SkeletonBubble />
              : (
                <>
                  {/* Message de bienvenue */}
                  {visibleMsgs.length === 0 && !showTyping && (
                    <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
                      <span className="text-4xl" role="img" aria-label="Bonjour">👋</span>
                      <p className="text-sm leading-relaxed text-gray-500 dark:text-gray-400">
                        Bonjour&nbsp;! Pose-moi une question sur mes projets,
                        mes compétences ou mon parcours.
                      </p>
                    </div>
                  )}

                  {visibleMsgs.map((msg) => (
                    <MessageBubble key={msg.id} message={msg} />
                  ))}

                  {showTyping && <TypingIndicator />}
                </>
              )
            }

            <div ref={bottomRef} aria-hidden="true" />
          </div>
        </div>

        {/* ── Footer ──────────────────────────────────────────────── */}
        <div className="shrink-0 border-t border-gray-100 p-3 dark:border-gray-800">
          <ChatInput onSend={sendMessage} isLoading={isLoading} />

          {/* Barre basse */}
          <div className="mt-2 flex items-center justify-between px-0.5">
            <p className="text-[10px] text-gray-400">Alimenté par RAG</p>

            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                className="text-[10px] text-gray-400 underline-offset-2 transition-colors hover:text-red-500 hover:underline"
              >
                {confirmClear ? 'Confirmer ?' : 'Effacer la conversation'}
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
