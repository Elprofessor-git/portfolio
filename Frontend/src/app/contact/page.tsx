import type { Metadata } from 'next';

import { buildMetadata, buildOgUrl } from '@/lib/seo';
import ContactForm    from '@/components/contact/ContactForm';
import ContactSidebar from '@/components/contact/ContactSidebar';

// ─── Métadonnées ──────────────────────────────────────────────────────────────

export const metadata: Metadata = buildMetadata({
  title:       'Contact',
  description: "Discutons de ton projet ou d'une opportunité de collaboration. Je réponds sous 48h.",
  path:        '/contact',
  ogImage:     buildOgUrl({
    title:    'Contact',
    subtitle: "Discutons de ton projet ou d'une opportunité de collaboration",
    type:     'page',
  }),
});

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ContactPage() {
  return (
    <main>
      <div className="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8">

        {/* ── En-tête ──────────────────────────────────────────────────────── */}
        <section className="pt-16 pb-12 sm:pt-24 sm:pb-16" aria-labelledby="contact-heading">
          <div className="mx-auto max-w-2xl text-center">

            <h1
              id="contact-heading"
              className="
                text-4xl font-extrabold tracking-tight text-gray-900
                sm:text-5xl
                dark:text-white
              "
            >
              Travaillons{' '}
              <span className="bg-gradient-to-r from-indigo-600 to-violet-500 bg-clip-text text-transparent">
                ensemble
              </span>
            </h1>

            <p className="mt-4 text-base leading-relaxed text-gray-500 sm:text-lg dark:text-gray-400">
              Tu as un projet en tête, une mission freelance ou une idée de collaboration ?
              <br className="hidden sm:block" />
              {' '}Envoie-moi un message — je reviens vers toi sous 48h ouvrées.
            </p>

          </div>
        </section>

        {/* ── Séparateur ───────────────────────────────────────────────────── */}
        <div
          className="h-px bg-gradient-to-r from-transparent via-gray-200 to-transparent dark:via-gray-700"
          aria-hidden="true"
        />

        {/* ── Formulaire + sidebar ─────────────────────────────────────────── */}
        <section
          aria-label="Formulaire et informations de contact"
          className="py-16 sm:py-20"
        >
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_380px]">

            {/* Formulaire — premier dans le DOM = premier sur mobile */}
            <div>
              <ContactForm />
            </div>

            {/* Sidebar — naturellement en dessous sur mobile, à droite sur desktop */}
            <div>
              <ContactSidebar />
            </div>

          </div>
        </section>

        {/* ── Mention légale ───────────────────────────────────────────────── */}
        <div className="pb-12 sm:pb-16">
          <p className="text-center text-xs text-gray-400 dark:text-gray-600">
            Les données soumises sont utilisées uniquement pour répondre à ta demande
            et ne sont pas partagées.
          </p>
        </div>

      </div>
    </main>
  );
}
