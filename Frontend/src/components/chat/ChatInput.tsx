'use client';

import { useCallback, useRef, useState } from 'react';
import { IconSend }                       from '@tabler/icons-react';
import { useChatStore }                   from '@/store/chatStore';

// ─── Constants ────────────────────────────────────────────────────────────────

const MAX_CHARS  = 500;
const WARN_CHARS = 450;
const SHOW_COUNT = 200;

const SUGGESTIONS = [
  'Quels projets avec FastAPI ?',
  "Tes projets avec de l'IA ?",
  "Comment tu gères l'auth ?",
] as const;

// ─── Spinner ──────────────────────────────────────────────────────────────────

function Spinner() {
  return (
    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2.5" className="opacity-25" />
      <path
        fill="currentColor"
        d="M4 12a8 8 0 0 1 8-8V0C5.373 0 0 5.373 0 12h4Z"
        className="opacity-75"
      />
    </svg>
  );
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface ChatInputProps {
  onSend:    (query: string) => void;
  isLoading: boolean;
  disabled?: boolean;
}

// ─── ChatInput ────────────────────────────────────────────────────────────────

export default function ChatInput({ onSend, isLoading, disabled = false }: ChatInputProps) {
  const [value, setValue] = useState('');
  const textareaRef       = useRef<HTMLTextAreaElement>(null);
  const hasMessages       = useChatStore((s) => s.messages.length > 0);

  const charCount  = value.length;
  const isDisabled = isLoading || disabled;
  const isEmpty    = !value.trim();

  // ── Auto-resize ─────────────────────────────────────────────────────────────

  const resize = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, []);

  // ── Envoi ───────────────────────────────────────────────────────────────────

  const submit = useCallback(() => {
    const text = value.trim();
    if (!text || isDisabled) return;
    onSend(text);
    setValue('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  }, [value, isDisabled, onSend]);

  // ── Handlers ────────────────────────────────────────────────────────────────

  function handleChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    setValue(e.target.value);
    resize();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-2">

      {/* ── Suggestions ───────────────────────────────────────────────── */}
      {!hasMessages && (
        <div className="flex flex-wrap gap-1.5 px-0.5">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onSend(s)}
              disabled={isDisabled}
              className="
                rounded-full border border-indigo-200 bg-indigo-50
                px-3 py-1 text-[11px] font-medium text-indigo-700
                transition-colors
                hover:border-indigo-300 hover:bg-indigo-100
                disabled:cursor-not-allowed disabled:opacity-50
                dark:border-indigo-800/60 dark:bg-indigo-950/50
                dark:text-indigo-300 dark:hover:bg-indigo-900/60
              "
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* ── Conteneur input ───────────────────────────────────────────── */}
      <div
        className="
          overflow-hidden rounded-xl border border-gray-200 bg-gray-50
          transition-colors
          focus-within:border-indigo-400 focus-within:bg-white
          dark:border-gray-700 dark:bg-gray-800
          dark:focus-within:border-indigo-500 dark:focus-within:bg-gray-900
        "
      >
        {/* Textarea auto-resize */}
        <textarea
          ref={textareaRef}
          value={value}
          rows={1}
          maxLength={MAX_CHARS}
          placeholder="Pose une question sur mes projets..."
          disabled={isDisabled}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          aria-label="Message"
          className="
            block w-full resize-none bg-transparent
            px-4 pt-3 pb-1
            text-sm leading-relaxed text-gray-900
            placeholder:text-gray-400
            focus:outline-none
            disabled:cursor-not-allowed disabled:opacity-60
            dark:text-white dark:placeholder:text-gray-500
          "
          style={{ maxHeight: '7.5rem' }}
        />

        {/* Barre basse : compteur + bouton ────────────────────────── */}
        <div className="flex items-center justify-between px-3 pb-2.5 pt-1">

          {/* Compteur (visible seulement > 200 chars) */}
          {charCount > SHOW_COUNT ? (
            <span
              aria-live="polite"
              className={`text-[11px] tabular-nums transition-colors ${
                charCount > WARN_CHARS ? 'text-red-500' : 'text-gray-400'
              }`}
            >
              {charCount}&thinsp;/&thinsp;{MAX_CHARS}
            </span>
          ) : (
            // placeholder vide — maintient la hauteur de la barre
            <span aria-hidden="true" />
          )}

          {/* Bouton envoi */}
          <button
            type="button"
            onClick={submit}
            disabled={isEmpty || isDisabled}
            aria-label="Envoyer"
            className="
              flex h-8 w-8 shrink-0 items-center justify-center
              rounded-lg bg-indigo-600 text-white
              transition-all hover:bg-indigo-700
              disabled:cursor-not-allowed disabled:opacity-40
            "
          >
            {isLoading ? <Spinner /> : <IconSend size={15} stroke={2} />}
          </button>
        </div>
      </div>

      {/* Hint clavier (première visite) */}
      {!hasMessages && (
        <p className="px-0.5 text-[10px] text-gray-400 dark:text-gray-600">
          Entrée pour envoyer · Shift+Entrée pour un retour à la ligne
        </p>
      )}

    </div>
  );
}
