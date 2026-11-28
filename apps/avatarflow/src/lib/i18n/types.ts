/** Supported UI locales. Order drives the language switcher. */
export const LOCALES = ['zh', 'en', 'ja'] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'zh';

/** BCP 47 tags used for <html lang>, Intl formatting and SEO. */
export const LOCALE_TAGS: Record<Locale, string> = {
  zh: 'zh-CN',
  en: 'en',
  ja: 'ja',
};

/** Open Graph locale tags. */
export const OG_LOCALES: Record<Locale, string> = {
  zh: 'zh_CN',
  en: 'en_US',
  ja: 'ja_JP',
};

/** Endonyms shown in the switcher. */
export const LOCALE_NAMES: Record<Locale, string> = {
  zh: '中文',
  en: 'English',
  ja: '日本語',
};

export const LOCALE_COOKIE = 'avatarflow_locale';
export const LOCALE_STORAGE_KEY = 'avatarflow_locale';
const LOCALE_MAX_AGE = 60 * 60 * 24 * 365;

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

/** Map a browser / Accept-Language style value to a supported locale. */
export function detectLocale(input?: string | null): Locale {
  if (!input) return DEFAULT_LOCALE;
  const normalized = input.toLowerCase();
  if (normalized.startsWith('ja')) return 'ja';
  if (normalized.startsWith('en')) return 'en';
  if (normalized.startsWith('zh')) return 'zh';
  return DEFAULT_LOCALE;
}

export function localeCookieValue(locale: Locale, maxAge = LOCALE_MAX_AGE): string {
  const secure = typeof document !== 'undefined' && document.location.protocol === 'https:' ? '; Secure' : '';
  return `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
}
