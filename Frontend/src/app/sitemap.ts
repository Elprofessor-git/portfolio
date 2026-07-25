import type { MetadataRoute } from 'next';
import { getAllProjectSlugs } from '@/lib/api';
import { siteConfig } from '@/lib/seo';

// Re-génère le sitemap toutes les heures ; les mutations projets
// déclenchent une invalidation immédiate via revalidatePath('/sitemap.xml').
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const slugs = await getAllProjectSlugs().catch(() => [] as string[]);
  const base  = siteConfig.url;
  const now   = new Date();

  const staticPages: MetadataRoute.Sitemap = [
    { url: base,                  lastModified: now, changeFrequency: 'weekly',  priority: 1.0 },
    { url: `${base}/projects`,    lastModified: now, changeFrequency: 'weekly',  priority: 0.9 },
    { url: `${base}/about`,       lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${base}/contact`,     lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
  ];

  const projectPages: MetadataRoute.Sitemap = slugs.map((slug) => ({
    url:             `${base}/projects/${slug}`,
    lastModified:    now,
    changeFrequency: 'monthly',
    priority:        0.8,
  }));

  return [...staticPages, ...projectPages];
}
