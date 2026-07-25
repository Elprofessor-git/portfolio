import type { Metadata, Viewport } from 'next';
import 'highlight.js/styles/github-dark.css';
import './globals.css';
import { buildOgUrl } from '@/lib/seo';

import { Toaster } from 'sonner';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import ChatController from '@/components/chat/ChatController';

// ─── Métadonnées globales ─────────────────────────────────────────────────────

const SITE_URL  = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://boubaker.dev';
const FULL_NAME = 'Boubaker';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),

  title: {
    default:  `${FULL_NAME} — Développeur Full-Stack & IA`,
    template: `%s | ${FULL_NAME}`,
  },
  description:
    'Développeur Full-Stack spécialisé en Next.js, FastAPI et IA. Découvrez mes projets et discutez avec mon assistant AI.',
  keywords: ['développeur', 'full-stack', 'Next.js', 'FastAPI', 'PostgreSQL', 'IA', 'RAG', 'portfolio'],
  authors:  [{ name: FULL_NAME, url: SITE_URL }],
  creator:  FULL_NAME,

  robots: {
    index:     true,
    follow:    true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large' },
  },

  openGraph: {
    type:        'website',
    locale:      'fr_FR',
    url:         SITE_URL,
    siteName:    `Portfolio — ${FULL_NAME}`,
    title:       `${FULL_NAME} — Développeur Full-Stack & IA`,
    description: 'Développeur Full-Stack spécialisé en Next.js, FastAPI et IA. Découvrez mes projets et discutez avec mon assistant AI.',
    images: [
      {
        url:    buildOgUrl({ title: FULL_NAME, subtitle: 'Développeur Full-Stack & IA' }),
        width:  1200,
        height: 630,
        alt:    `Portfolio ${FULL_NAME}`,
      },
    ],
  },

  twitter: {
    card:        'summary_large_image',
    title:       `${FULL_NAME} — Développeur Full-Stack & IA`,
    description: 'Développeur Full-Stack spécialisé en Next.js, FastAPI et IA. Découvrez mes projets et discutez avec mon assistant AI.',
    images:      [buildOgUrl({ title: FULL_NAME, subtitle: 'Développeur Full-Stack & IA' })],
    creator:     '@boubaker_dev',
  },

  icons: {
    icon: [
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }],
    other: [{ rel: 'mask-icon', url: '/safari-pinned-tab.svg' }],
  },

  manifest: '/site.webmanifest',

  verification: {
    google: 'GOOGLE_SEARCH_CONSOLE_ID',
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)',  color: '#030712' },
  ],
};

// ─── Layout ───────────────────────────────────────────────────────────────────

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    /*
     * suppressHydrationWarning : évite l'avertissement React lorsqu'une
     * extension navigateur (ex: dark-mode OS) modifie l'attribut `class`
     * ou `style` de <html> avant la hydratation côté client.
     */
    <html
      lang="fr"
      suppressHydrationWarning
      className=""
    >
      <body className="flex min-h-dvh flex-col bg-white font-sans antialiased dark:bg-gray-950">
        {/* Navbar sticky */}
        <Navbar />

        {/* Contenu de la page */}
        <div className="flex-1">
          {children}
        </div>

        {/* Footer */}
        <Footer />

        {/* Chat global — disponible sur toutes les pages */}
        <ChatController />

        <Toaster richColors position="bottom-right" />
      </body>
    </html>
  );
}
