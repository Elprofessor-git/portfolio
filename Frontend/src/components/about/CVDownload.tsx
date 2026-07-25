import { IconDownload, IconMail } from '@tabler/icons-react';
import Link from 'next/link';

export default function CVDownload() {
  return (
    <section
      className="rounded-2xl border border-gray-100 bg-gray-50 px-6 py-12 text-center dark:border-gray-800 dark:bg-gray-900/50 sm:px-12"
      aria-labelledby="cv-download-heading"
    >
      <h2
        id="cv-download-heading"
        className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl"
      >
        Intéressé par mon profil&nbsp;?
      </h2>

      <p className="mx-auto mt-3 max-w-lg text-base text-gray-500 dark:text-gray-400">
        Mon CV détaille mon parcours complet, mes projets et mes compétences
        techniques.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
        {/* Bouton primaire — passe par /api/cv pour logguer le téléchargement */}
        <a
          href="/api/cv"
          download="CV-Boubaker.pdf"
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition-all hover:-translate-y-0.5 hover:bg-indigo-700 hover:shadow-indigo-500/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          <IconDownload size={16} stroke={2} aria-hidden="true" />
          Télécharger le CV (PDF)
        </a>

        {/* Bouton secondaire */}
        <Link
          href="/contact"
          className="inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-6 py-3 text-sm font-semibold text-gray-700 shadow-sm transition-all hover:-translate-y-0.5 hover:border-gray-400 hover:shadow dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:border-gray-600"
        >
          <IconMail size={16} stroke={1.75} aria-hidden="true" />
          Me contacter
        </Link>
      </div>
    </section>
  );
}
