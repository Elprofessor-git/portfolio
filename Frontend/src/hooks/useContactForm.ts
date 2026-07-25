'use client';

import { useRef, useState }      from 'react';
import { useForm, UseFormReturn } from 'react-hook-form';
import { zodResolver }            from '@hookform/resolvers/zod';
import {
  ContactSchema,
  type ContactFormData,
}                                 from '@/lib/validations/contact';

// ─── Types ────────────────────────────────────────────────────────────────────

export type ContactStatus = 'idle' | 'submitting' | 'success' | 'error';

export interface UseContactFormReturn {
  form:         UseFormReturn<ContactFormData>;
  status:       ContactStatus;
  errorMessage: string | null;
  charCount:    number;
  showBudget:   boolean;
  onSubmit:     (data: ContactFormData) => Promise<void>;
  resetForm:    () => void;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useContactForm(): UseContactFormReturn {
  // Timestamp de montage — envoyé avec le formulaire pour la vérif temporelle
  const loadedAt = useRef<number>(Date.now());

  const [status, setStatus]               = useState<ContactStatus>('idle');
  const [errorMessage, setErrorMessage]   = useState<string | null>(null);

  const form = useForm<ContactFormData>({
    resolver: zodResolver(ContactSchema),
    defaultValues: {
      name:     '',
      email:    '',
      message:  '',
      honeypot: '',
    },
  });

  // ── Derived state ─────────────────────────────────────────────────────────

  const subject    = form.watch('subject');
  const message    = form.watch('message') ?? '';
  const charCount  = message.length;
  const showBudget = subject === 'mission';

  // ── Submit handler ────────────────────────────────────────────────────────

  async function onSubmit(data: ContactFormData): Promise<void> {
    // 1. Honeypot côté client — abort silencieux
    if (data.honeypot) return;

    setStatus('submitting');
    setErrorMessage(null);

    let res: Response;
    let body: { error?: string; details?: Record<string, string[]> };

    try {
      res  = await fetch('/api/contact', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ ...data, loadedAt: loadedAt.current }),
      });
      body = await res.json();
    } catch {
      setStatus('error');
      setErrorMessage("Impossible d'envoyer le message. Vérifie ta connexion.");
      return;
    }

    if (res.ok) {
      setStatus('success');
      return;
    }

    setStatus('error');

    switch (res.status) {
      case 429:
        setErrorMessage(body.error ?? 'Trop de messages envoyés. Réessaie plus tard.');
        break;

      case 400:
        // Le serveur peut retourner des erreurs par champ — on les remonte dans le form
        if (body.details) {
          for (const [field, messages] of Object.entries(body.details)) {
            form.setError(field as keyof ContactFormData, {
              message: messages[0],
            });
          }
        }
        setErrorMessage(body.error ?? 'Données invalides. Vérifie le formulaire.');
        break;

      default:
        setErrorMessage("Une erreur s'est produite. Réessaie dans quelques instants.");
    }
  }

  // ── Reset ─────────────────────────────────────────────────────────────────

  function resetForm(): void {
    setStatus('idle');
    setErrorMessage(null);
    form.reset();
  }

  // ── Return ────────────────────────────────────────────────────────────────

  return {
    form,
    status,
    errorMessage,
    charCount,
    showBudget,
    onSubmit,
    resetForm,
  };
}
