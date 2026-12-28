import { ImageResponse } from 'next/og';
import { OgCard } from '@/components/OgCard';
import { SITE_NAME } from '@/lib/seo';

export const alt = `${SITE_NAME} — Interactive Brand Studio`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return new ImageResponse(
    <OgCard
      headline="Try the"
      highlight="Brand Studio."
      subline="Upload your logo, extract colors, export a 1024px HD PNG."
    />,
    size,
  );
}
