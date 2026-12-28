/**
 * Central SEO / site metadata.
 *
 * All public URLs are derived from a single configurable base so that
 * canonical tags, hreflang alternates, Open Graph tags, sitemap and robots
 * stay consistent across local development and production deployments.
 */

import { createTranslator, DEFAULT_LOCALE, OG_LOCALES, translate, type Locale } from '@/lib/i18n';
import { MARKETING_PATHS, type MarketingPath } from '@/lib/i18n/urls';

export { MARKETING_PATHS, type MarketingPath };

/** Canonical public origin, without a trailing slash. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  'http://localhost:3000'
).replace(/\/+$/, '');

export const SITE_NAME = 'AvatarFlow';
export const GITHUB_URL = 'https://github.com/aircrushin/AvatarFlow';

export const CONTACT_EMAIL = (process.env.NEXT_PUBLIC_CONTACT_EMAIL || '').trim();
export const CONTACT_URL = (
  process.env.NEXT_PUBLIC_CONTACT_URL ||
  (CONTACT_EMAIL ? `mailto:${CONTACT_EMAIL}` : `${GITHUB_URL}/issues/new`)
).trim();

/** Default metadata values for callers without a locale context. */
export const SITE_TITLE = translate(DEFAULT_LOCALE, 'public.seo.title');
export const SITE_DESCRIPTION = translate(DEFAULT_LOCALE, 'public.seo.description');
export const SITE_KEYWORDS = translate(DEFAULT_LOCALE, 'public.seo.keywords').split('|');
export const SITE_LOCALE = OG_LOCALES[DEFAULT_LOCALE];

/** Locale-aware title, description, keywords and OG locale. */
export function getSiteSeo(locale: Locale) {
  const t = createTranslator(locale);
  return {
    title: t('public.seo.title'),
    description: t('public.seo.description'),
    keywords: t('public.seo.keywords').split('|'),
    ogLocale: OG_LOCALES[locale],
  };
}

/**
 * Build an absolute public URL from a root-relative path.
 * e.g. absoluteUrl('/showcase') -> 'https://example.com/showcase'
 */
export function absoluteUrl(path = '/'): string {
  if (/^https?:\/\//i.test(path)) return path;
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_URL}${clean}`;
}

/** URL prefix for a locale: en uses clean URLs, other locales use /zh and /ja. */
export function localePathPrefix(locale: Locale): string {
  return locale === DEFAULT_LOCALE ? '' : `/${locale}`;
}

/** Absolute URL for a marketing path in a given locale. */
export function localizedUrl(locale: Locale, path: MarketingPath): string {
  const prefix = localePathPrefix(locale);
  const clean = path === '/' ? '' : path;
  return absoluteUrl(`${prefix}${clean}` || '/');
}

/**
 * Next.js `alternates` metadata with a self-referencing canonical and full
 * hreflang cluster (including x-default -> English).
 */
export function alternatesFor(locale: Locale, path: MarketingPath) {
  return {
    canonical: localizedUrl(locale, path),
    languages: {
      en: localizedUrl('en', path),
      zh: localizedUrl('zh', path),
      ja: localizedUrl('ja', path),
      'x-default': localizedUrl(DEFAULT_LOCALE, path),
    },
  };
}

/**
 * Only curated, published demo campaigns are eligible for search indexing.
 * User-created event pages stay noindex to avoid thin / transient content.
 */
export const INDEXABLE_DEMO_SLUGS = [
  'product-hunt-launch',
  'devconf-global-2026',
  'acme-team-offsite',
] as const;

export function isIndexableDemo(slug: string): boolean {
  return (INDEXABLE_DEMO_SLUGS as readonly string[]).includes(slug);
}

/** Safe JSON-LD serializer (escapes '<' so embedded text cannot break out of <script>). */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
