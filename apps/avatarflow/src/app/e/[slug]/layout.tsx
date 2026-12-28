import type { Metadata } from 'next';

/**
 * Event participation flow (/e/[slug]/create and /result) is transient and
 * must never be indexed. The curated event intro page overrides this metadata
 * with index: true for whitelisted demo slugs.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function EventLayout({ children }: { children: React.ReactNode }) {
  return children;
}
