import type { MetadataRoute } from 'next';
import { repos } from '@/lib/db';
import { LOCALES } from '@/lib/i18n';
import { absoluteUrl, alternatesFor, INDEXABLE_DEMO_SLUGS, isIndexableDemo, MARKETING_PATHS } from '@/lib/seo';

/**
 * Every indexable marketing page in all three URL locales plus curated demo
 * campaigns. User-created /e/[slug] pages are intentionally excluded.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [];

  for (const path of MARKETING_PATHS) {
    for (const locale of LOCALES) {
      const alternates = alternatesFor(locale, path);
      entries.push({
        url: alternates.canonical,
        changeFrequency: path === '/' ? 'weekly' : 'monthly',
        priority: path === '/' ? 1 : path === '/try' ? 0.9 : 0.7,
        alternates: { languages: alternates.languages },
      });
    }
  }

  try {
    const events = await repos().events.list();
    for (const event of events) {
      if (!isIndexableDemo(event.slug)) continue;
      entries.push({
        url: absoluteUrl(`/e/${event.slug}`),
        lastModified: event.updatedAt ? new Date(event.updatedAt) : undefined,
        changeFrequency: 'monthly',
        priority: 0.6,
      });
    }
  } catch {
    // Marketing URLs stay in the sitemap even if the DB is temporarily unavailable.
  }

  const included = new Set(entries.map((entry) => entry.url));
  for (const slug of INDEXABLE_DEMO_SLUGS) {
    const url = absoluteUrl(`/e/${slug}`);
    if (!included.has(url)) entries.push({ url, changeFrequency: 'monthly', priority: 0.6 });
  }

  return entries;
}
