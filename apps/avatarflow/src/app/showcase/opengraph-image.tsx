import { ImageResponse } from 'next/og';
import { OgCard } from '@/components/OgCard';
import { SITE_NAME } from '@/lib/seo';

export const alt = `${SITE_NAME} — Live brand avatar demos`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return new ImageResponse(
    <OgCard
      headline="See it"
      highlight="in action."
      subline="Explore published brand avatar campaigns and try the creator."
    />,
    size,
  );
}
