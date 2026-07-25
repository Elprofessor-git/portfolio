'use client';

import { useEffect, useState } from 'react';
import { useContactForm }      from '@/hooks/useContactForm';

// ─── Icons ────────────────────────────────────────────────────────────────────

function IconX({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round"
      className={className} aria-hidden="true"
    >
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

function IconSpinner({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round"
      className={className} aria-hidden="true"
    >
      <path d="M12 3a9 9 0 1 0 9 9" />
    </svg>
  );
}

function IconCircleCheck({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round"
      className={className} aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

// ─── Constants ────────────────────────────────────────────────────────────────

const SUBJECT_OPTIONS = [
  { value: 'mission',       emoji: '💼', label: 'Mission'       },
  { value: 'collaboration', emoji: '🤝', label: 'Collaboration' },
  { value: 'question',      emoji: '❓', label: 'Question'      },
  { value: 'autre',         emoji: '💬', label: 'Autre'         },
] as const;

const BUDGET_OPTIONS = [
  { value: '<1k',        label: '< 1k€'     },
  { value: '1k-5k',      label: '1k–5k€'    },
  { value: '5k-15k',     label: '5k–15k€'   },
  { value: '>15k',       label: '> 15k€'    },
  { value: 'non-défini', label: 'À discuter' },
] as const;

// ─── Sub-components ───────────────────────────────────────────────────────────

function SuccessState({ onReset }: { onReset: () => void }) {
  return (
    <div
      role="status"
      className="flex animate-fade-in-up flex-col items-center gap-6 py-16 text-center"
    >
      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
        <IconCircleCheck className="h-10 w-10 text-green-600 dark:text-green-400" />
      </div>

      <div className="space-y-2">
        <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
          Message envoyé !
        </h3>
        <p className="max-w-sm text-sm leading-relaxed text-gray-500 dark:text-gray-400">
          Merci pour ton message. Je te recontacte sous 48h ouvrées.
        </p>
      </div>

      <button
        type="button"
        onClick={onReset}
        className="
          rounded-xl border border-gray-200 bg-white
          px-5 py-2.5 text-sm font-medium text-gray-700 shadow-sm
          transition-colors
          hover:bg-gray-50
          dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800
          focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2
          dark:focus:ring-offset-gray-950
        "
      >
        Envoyer un autre message
      </button>
    </div>
  );
}

function ErrorBanner({
  message,
  onDismiss,
}: {
  message:   string;
  onDismiss: () => void;
}) {
  return (
    <div
      role="alert"
      className="
        flex items-start gap-3 rounded-xl border border-red-200 bg-red-50
        px-4 py-3
        dark:border-red-900/40 dark:bg-red-900/20
      "
    >
      <p className="flex-1 text-sm leading-relaxed text-red-700 dark:text-red-400">
        {message}
      </p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Fermer"
        className="
          shrink-0 rounded text-red-400
          transition-colors hover:text-red-600
          dark:text-red-500 dark:hover:text-red-300
          focus:outline-none focus:ring-2 focus:ring-red-500
        "
      >
        <IconX className="h-4 w-4" />
      </button>
    </div>
  );
}

// ─── Shared input class ───────────────────────────────────────────────────────

const inputCls = `
  w-full rounded-xl border border-gray-200 bg-white
  px-4 py-2.5 text-sm text-gray-900 shadow-sm
  placeholder:text-gray-400
  focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20
  dark:border-gray-700 dark:bg-gray-900 dark:text-white
  dark:placeholder:text-gray-500 dark:focus:border-indigo-500 dark:focus:ring-indigo-500/20
`;

const labelCls = 'mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300';
const errorCls = 'mt-1.5 text-sm text-red-600 dark:text-red-400';

// ─── Main Component ───────────────────────────────────────────────────────────

export default function ContactForm() {
  const {
    form, status, errorMessage, charCount, showBudget, onSubmit, resetForm,
  } = useContactForm();

  const { register, handleSubmit, formState: { errors }, watch, setValue } = form;

  const [bannerDismissed, setBannerDismissed] = useState(false);
  const selectedSubject = watch('subject');
  const selectedBudget  = watch('budget');

  // Clear budget when subject switches away from 'mission'
  useEffect(() => {
    if (!showBudget) setValue('budget', undefined);
  }, [showBudget, setValue]);

  // Reveal banner again on each new error
  useEffect(() => {
    setBannerDismissed(false);
  }, [errorMessage]);

  if (status === 'success') return <SuccessState onReset={resetForm} />;

  const isSubmitting = status === 'submitting';

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      aria-label="Formulaire de contact"
      className="space-y-6"
    >

      {/* ── Error banner ─────────────────────────────────────────────────── */}
      {status === 'error' && errorMessage && !bannerDismissed && (
        <ErrorBanner
          message={errorMessage}
          onDismiss={() => setBannerDismissed(true)}
        />
      )}

      {/* ── 1. Nom ───────────────────────────────────────────────────────── */}
      <div>
        <label htmlFor="contact-name" className={labelCls}>
          Nom complet
        </label>
        <input
          id="contact-name"
          type="text"
          placeholder="Jean Dupont"
          autoComplete="name"
          aria-describedby={errors.name ? 'name-error' : undefined}
          aria-invalid={!!errors.name}
          {...register('name')}
          className={inputCls}
        />
        {errors.name && (
          <p id="name-error" role="alert" className={errorCls}>
            {errors.name.message}
          </p>
        )}
      </div>

      {/* ── 2. Email ─────────────────────────────────────────────────────── */}
      <div>
        <label htmlFor="contact-email" className={labelCls}>
          Adresse email
        </label>
        <input
          id="contact-email"
          type="email"
          placeholder="jean@exemple.com"
          autoComplete="email"
          aria-describedby={errors.email ? 'email-error' : undefined}
          aria-invalid={!!errors.email}
          {...register('email')}
          className={inputCls}
        />
        {errors.email && (
          <p id="email-error" role="alert" className={errorCls}>
            {errors.email.message}
          </p>
        )}
      </div>

      {/* ── 3. Sujet ─────────────────────────────────────────────────────── */}
      <fieldset className="m-0 border-0 p-0">
        <legend className="mb-3 text-sm font-medium text-gray-700 dark:text-gray-300">
          Sujet
        </legend>

        <div
          className="grid grid-cols-2 gap-3 sm:grid-cols-4"
          aria-describedby={errors.subject ? 'subject-error' : undefined}
        >
          {SUBJECT_OPTIONS.map((opt) => {
            const selected = selectedSubject === opt.value;
            return (
              <label
                key={opt.value}
                className={`
                  flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border
                  px-3 py-3.5 text-sm font-medium
                  transition-all duration-200
                  ${selected
                    ? 'border-violet-500 bg-violet-50 text-violet-700 shadow-sm dark:border-violet-500 dark:bg-violet-950/30 dark:text-violet-300'
                    : `border-gray-200 bg-white text-gray-600
                       hover:border-gray-300 hover:bg-gray-50
                       dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400
                       dark:hover:border-gray-600 dark:hover:bg-gray-800`
                  }
                `}
              >
                <input
                  type="radio"
                  value={opt.value}
                  {...register('subject')}
                  className="sr-only"
                />
                <span className="text-lg leading-none" aria-hidden="true">
                  {opt.emoji}
                </span>
                <span>{opt.label}</span>
              </label>
            );
          })}
        </div>

        {errors.subject && (
          <p id="subject-error" role="alert" className={errorCls}>
            {errors.subject.message}
          </p>
        )}
      </fieldset>

      {/* ── 4. Budget (slide-down conditionnel) ──────────────────────────── */}
      <div
        aria-hidden={!showBudget}
        className={`
          overflow-hidden transition-all duration-300 ease-in-out
          ${showBudget
            ? 'max-h-48 opacity-100'
            : 'max-h-0 opacity-0 pointer-events-none'
          }
        `}
      >
        <fieldset className="m-0 border-0 p-0">
          <legend className="mb-3 text-sm font-medium text-gray-700 dark:text-gray-300">
            Budget estimé
          </legend>

          <div
            className="flex flex-wrap gap-2"
            aria-describedby={errors.budget ? 'budget-error' : undefined}
          >
            {BUDGET_OPTIONS.map((opt) => {
              const selected = selectedBudget === opt.value;
              return (
                <label
                  key={opt.value}
                  className={`
                    cursor-pointer rounded-full border
                    px-4 py-1.5 text-sm font-medium
                    transition-all duration-200
                    ${selected
                      ? 'border-violet-500 bg-violet-600 text-white shadow-sm dark:border-violet-400 dark:bg-violet-600'
                      : `border-gray-200 bg-white text-gray-600
                         hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700
                         dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400
                         dark:hover:border-violet-700 dark:hover:bg-violet-900/20 dark:hover:text-violet-300`
                    }
                  `}
                >
                  <input
                    type="radio"
                    value={opt.value}
                    {...register('budget')}
                    className="sr-only"
                  />
                  {opt.label}
                </label>
              );
            })}
          </div>

          {errors.budget && (
            <p id="budget-error" role="alert" className={errorCls}>
              {errors.budget.message}
            </p>
          )}
        </fieldset>
      </div>

      {/* ── 5. Message ───────────────────────────────────────────────────── */}
      <div>
        <label htmlFor="contact-message" className={labelCls}>
          Message
        </label>
        <textarea
          id="contact-message"
          rows={5}
          placeholder="Décris ton projet ou ta demande…"
          aria-describedby={[
            'message-counter',
            errors.message ? 'message-error' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          aria-invalid={!!errors.message}
          {...register('message')}
          className={`${inputCls} resize-y`}
        />

        <div className="mt-1.5 flex items-start justify-between gap-4">
          <span className="min-h-[1.25rem]">
            {errors.message && (
              <p id="message-error" role="alert" className={errorCls.replace('mt-1.5 ', '')}>
                {errors.message.message}
              </p>
            )}
          </span>

          <p
            id="message-counter"
            aria-live="polite"
            aria-atomic="true"
            className={`
              shrink-0 text-xs tabular-nums transition-colors duration-200
              ${charCount > 1800
                ? 'font-semibold text-red-500 dark:text-red-400'
                : 'text-gray-400 dark:text-gray-500'
              }
            `}
          >
            {charCount} / 2 000
          </p>
        </div>
      </div>

      {/* ── 6. Honeypot (anti-spam, invisible aux humains) ───────────────── */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="contact-website">Ne pas remplir ce champ</label>
        <input
          id="contact-website"
          type="text"
          {...register('honeypot')}
          autoComplete="off"
          tabIndex={-1}
        />
      </div>

      {/* ── 7. Submit ────────────────────────────────────────────────────── */}
      <button
        type="submit"
        disabled={isSubmitting}
        className="
          w-full rounded-xl bg-indigo-600 px-6 py-3
          text-sm font-semibold text-white shadow-sm
          transition-all duration-200
          hover:bg-indigo-700 active:scale-[0.99]
          disabled:cursor-not-allowed disabled:opacity-60
          focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2
          dark:bg-indigo-500 dark:hover:bg-indigo-600
          dark:focus:ring-offset-gray-950
        "
      >
        {isSubmitting ? (
          <span className="flex items-center justify-center gap-2">
            <IconSpinner className="h-4 w-4 animate-spin" />
            Envoi en cours…
          </span>
        ) : (
          'Envoyer le message'
        )}
      </button>

    </form>
  );
}
