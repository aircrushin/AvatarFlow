import type { MetadataRoute } from 'next';
import { absoluteUrl, INDEXABLE_DEMO_SLUGS } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        // Longest-match rules allow the curated demos while blocking all other
        // transient /e/* event instances.
        allow: ['/', ...INDEXABLE_DEMO_SLUGS.map((slug) => `/e/${slug}`)],
        disallow: ['/admin', '/api/', '/e/'],
      },
    ],
    sitemap: absoluteUrl('/sitemap.xml'),
  };
}
