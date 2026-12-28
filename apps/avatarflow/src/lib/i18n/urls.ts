import { DEFAULT_LOCALE, type Locale } from './types';

/** Public marketing routes available in en / zh / ja URL variants. */
export const MARKETING_PATHS = ['/', '/try', '/showcase'] as const;
export type MarketingPath = (typeof MARKETING_PATHS)[number];

const MARKETING_SET = new Set<string>(MARKETING_PATHS);
const URL_LOCALES = new Set<string>(['zh', 'ja']);

function normalize(pathname: string): string {
  const clean = pathname.replace(/\/+$/, '');
  return clean || '/';
}

/** Split a pathname into its URL locale and the underlying marketing route. */
export function parseUrlLocale(pathname: string): { locale: Locale; cleanPath: string } {
  const segments = normalize(pathname).split('/').filter(Boolean);
  const first = segments[0];
  if (first && URL_LOCALES.has(first)) {
    const rest = `/${segments.slice(1).join('/')}`;
    return { locale: first as Locale, cleanPath: normalize(rest) };
  }
  return { locale: DEFAULT_LOCALE, cleanPath: normalize(pathname) };
}

/** True when the given pathname is an indexable marketing URL (with or without locale prefix). */
export function isMarketingUrl(pathname: string): boolean {
  return MARKETING_SET.has(parseUrlLocale(pathname).cleanPath);
}

/** Root-relative URL for a marketing path in the target locale. */
export function localizedHref(locale: Locale, path: MarketingPath): string {
  const prefix = locale === DEFAULT_LOCALE ? '' : `/${locale}`;
  return `${prefix}${path === '/' ? '' : path}` || '/';
}

/** Build the equivalent URL for a target locale, or keep non-marketing URLs unchanged. */
export function localizedClientPath(locale: Locale, pathname: string): string {
  const { cleanPath } = parseUrlLocale(pathname);
  if (!MARKETING_SET.has(cleanPath)) return pathname;
  return localizedHref(locale, cleanPath as MarketingPath);
}
