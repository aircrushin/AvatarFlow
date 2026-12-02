/**
 * Central SEO / site metadata.
 *
 * All public URLs are derived from a single configurable base so that
 * canonical tags, Open Graph tags, sitemap and robots stay consistent
 * across local development and production deployments.
 */

import { createTranslator, DEFAULT_LOCALE, OG_LOCALES, translate, type Locale } from '@/lib/i18n';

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
