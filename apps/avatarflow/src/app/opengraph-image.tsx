import { ImageResponse } from 'next/og';
import { OgCard } from '@/components/OgCard';
import { SITE_NAME } from '@/lib/seo';

export const alt = `${SITE_NAME} — Brand avatar interaction platform`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** Auto-generated social share card for the homepage. */
export default function Image() {
  return new ImageResponse(
    <OgCard
      headline="Every scan,"
      highlight="a brand moment."
      subline="Branded avatar campaigns for teams and events."
    />,
    size,
  );
}
