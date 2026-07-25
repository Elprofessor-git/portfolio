import type { Metadata } from 'next';

export const siteConfig = {
  name:        'Boubaker',
  url:         process.env.NEXT_PUBLIC_SITE_URL ?? 'https://boubaker.dev',
  description: 'Développeur Full-Stack spécialisé en Next.js, FastAPI et IA. Découvrez mes projets et discutez avec mon assistant AI.',
  twitter:     '@boubaker_dev',
} as const;

export function buildOgUrl(params: {
  title:     string;
  subtitle?: string;
  type?:     'project' | 'page';
}): string {
  const url = new URL('/og', siteConfig.url);
  url.searchParams.set('title', params.title);
  if (params.subtitle) url.searchParams.set('subtitle', params.subtitle);
  if (params.type)     url.searchParams.set('type',     params.type);
  return url.toString();
}

export function buildMetadata(params: {
  title:       string;
  description: string;
  path:        string;
  ogImage?:    string;
  noIndex?:    boolean;
}): Metadata {
  const ogImage = params.ogImage ?? buildOgUrl({ title: params.title, type: 'page' });
  const canonical = `${siteConfig.url}${params.path}`;

  return {
    title:       params.title,
    description: params.description,
    alternates:  { canonical },
    robots: params.noIndex
      ? { index: false, follow: false }
      : { index: true,  follow: true  },
    openGraph: {
      title:       params.title,
      description: params.description,
      url:         canonical,
      images:      [{ url: ogImage, width: 1200, height: 630 }],
    },
    twitter: {
      card:        'summary_large_image',
      title:       params.title,
      description: params.description,
      images:      [ogImage],
    },
  };
}
