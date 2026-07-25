import { z } from 'zod';

export const ContactSchema = z.object({
  name: z
    .string()
    .min(2,   { message: 'Ton nom doit faire au moins 2 caractères' })
    .max(100, { message: 'Ton nom ne peut pas dépasser 100 caractères' }),

  email: z
    .string()
    .email({ message: 'Adresse email invalide' }),

  subject: z.enum(['mission', 'collaboration', 'question', 'autre'], {
    error: 'Choisis un sujet',
  }),

  budget: z
    .enum(['<1k', '1k-5k', '5k-15k', '>15k', 'non-défini'])
    .optional(),

  message: z
    .string()
    .min(20,   { message: 'Ton message doit faire au moins 20 caractères' })
    .max(2000, { message: 'Ton message ne peut pas dépasser 2 000 caractères' }),

  honeypot: z
    .string()
    .max(0, { message: 'Bot détecté' })
    .optional(),
});

export type ContactFormData = z.infer<typeof ContactSchema>;

export type ContactPayload = Omit<ContactFormData, 'honeypot'>;
