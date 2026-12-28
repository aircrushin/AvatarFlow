import type { MetadataRoute } from 'next';
import { getSiteSeo, SITE_NAME } from '@/lib/seo';

export default function manifest(): MetadataRoute.Manifest {
  const seo = getSiteSeo('en');
  return {
    name: `${SITE_NAME} — ${seo.title.replace(`${SITE_NAME} — `, '')}`,
    short_name: SITE_NAME,
    description: seo.description,
    start_url: '/',
    display: 'standalone',
    background_color: '#f7f8f5',
    theme_color: '#f7f8f5',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
    ],
  };
}
