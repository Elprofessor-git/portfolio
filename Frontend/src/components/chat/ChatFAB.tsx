'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname }                  from 'next/navigation';
import { IconMessageChatbot }           from '@tabler/icons-react';
import { useChatStore }                 from '@/store/chatStore';

// ─── Badge persistence ────────────────────────────────────────────────────────

const BADGE_KEY = 'chat_badge_dismissed';

function hasDismissedBadge(): boolean {
  try { return Boolean(localStorage.getItem(BADGE_KEY)); }
  catch { return true; }
}
function dismissBadge(): void {
  try { localStorage.setItem(BADGE_KEY, '1'); }
  catch { /* non-bloquant */ }
}

// ─── ChatFAB ─────────────────────────────────────────────────────────────────

export default function ChatFAB() {
  const { openChat } = useChatStore();
  const pathname     = usePathname();

  const [visible,      setVisible]      = useState(false);
  const [showTooltip,  setShowTooltip]  = useState(false);
  const [showBadge,    setShowBadge]    = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Animation d'entrée (délai 2s) ───────────────────────────────────────────

  useEffect(() => {
    timerRef.current = setTimeout(() => setVisible(true), 2_000);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, []);

  // ── Badge sur les pages projet ────────────────────────────────────────────────

  useEffect(() => {
    const isProjectPage = pathname.startsWith('/projects');
    if (isProjectPage && !hasDismissedBadge()) {
      setShowBadge(true);
    }
  }, [pathname]);

  // ── Ouverture ─────────────────────────────────────────────────────────────────

  function handleOpen() {
    if (showBadge) {
      dismissBadge();
      setShowBadge(false);
    }
    openChat();
  }

  // ── Rendu ─────────────────────────────────────────────────────────────────────

  return (
    <div
      className="fixed bottom-6 right-6 z-40"
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      {/* ── Tooltip ───────────────────────────────────────────────────── */}
      <div
        role="tooltip"
        aria-hidden={!showTooltip}
        className={`
          absolute right-full top-1/2 mr-3 -translate-y-1/2
          whitespace-nowrap rounded-xl
          bg-gray-900 px-3 py-2
          text-xs font-medium text-white shadow-lg
          pointer-events-none
          transition-all duration-200
          ${showTooltip ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-1'}
        `}
      >
        Parle avec l&apos;assistant
        {/* Flèche droite */}
        <span
          className="absolute left-full top-1/2 -translate-y-1/2 border-4 border-transparent border-l-gray-900"
          aria-hidden="true"
        />
      </div>

      {/* ── Bouton principal ──────────────────────────────────────────── */}
      <button
        type="button"
        onClick={handleOpen}
        aria-label="Ouvrir l'assistant IA"
        className={`
          relative flex h-14 w-14 items-center justify-center
          rounded-full text-white
          bg-gradient-to-br from-indigo-600 via-violet-600 to-teal-500
          shadow-lg shadow-indigo-500/40
          transition-all duration-300
          hover:scale-105 hover:shadow-xl hover:shadow-indigo-500/50
          focus-visible:outline focus-visible:outline-2
          focus-visible:outline-offset-2 focus-visible:outline-indigo-500
          ${visible
            ? 'scale-100 opacity-100'
            : 'scale-0 opacity-0 pointer-events-none'
          }
        `}
      >
        <IconMessageChatbot size={26} stroke={1.6} />

        {/* ── Badge notification ─────────────────────────────────────── */}
        {showBadge && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center">
            {/* Anneau pulse */}
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
            {/* Badge solide */}
            <span className="relative flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
              1
            </span>
          </span>
        )}
      </button>
    </div>
  );
}
