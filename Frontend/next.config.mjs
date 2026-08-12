import createMDX from '@next/mdx';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import rehypeSlug from 'rehype-slug';

const withMDX = createMDX({
  options: {
    remarkPlugins: [remarkGfm],
    rehypePlugins: [rehypeHighlight, rehypeSlug],
  },
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  // ── Build output ─────────────────────────────────────────────────────────
  // Requis par le Dockerfile multi-stage : génère .next/standalone avec
  // un server.js autonome (~80 MB) au lieu d'embarquer node_modules entier.
  output: 'standalone',

  // ── MDX ──────────────────────────────────────────────────────────────────
  pageExtensions: ['js', 'jsx', 'ts', 'tsx', 'md', 'mdx'],

  // ── Performance ──────────────────────────────────────────────────────────
  /** Gzip des réponses — actif par défaut, on l'explicite pour la doc */
  compress: true,

  /**
   * Optimisation d'images : formats modernes + domaines autorisés.
   * Ajoutez votre CDN si les images de projets sont externalisées.
   */
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
        port:     '8000',
        pathname: '/static/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: '**.amazonaws.com',
      },
      {
        protocol: 'https',
        hostname: '**.supabase.co',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
    ],
    formats: ['image/avif', 'image/webp'],
  },

  // ── En-têtes HTTP ─────────────────────────────────────────────────────────
  async headers() {
    return [
      {
        source:  '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff'                          },
          { key: 'X-Frame-Options',        value: 'SAMEORIGIN'                       },
          { key: 'Referrer-Policy',        value: 'strict-origin-when-cross-origin'  },
        ],
      },
      // Long cache sur les assets statiques (hachés par webpack → immutables)
      {
        source:  '/_next/static/(.*)',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
    ];
  },
};

export default withMDX(nextConfig);
