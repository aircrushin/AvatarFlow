import { LOCALE_TAGS, translate, type Locale } from '@/lib/i18n';

export function relativeTime(iso: string, now = Date.now(), locale: Locale = 'zh'): string {
  const min = Math.round((now - Date.parse(iso)) / 60000);
  if (min < 1) return translate(locale, 'common.time.justNow');
  if (min < 60) return translate(locale, 'common.time.minutesAgo', { n: min });
  const h = Math.round(min / 60);
  if (h < 24) return translate(locale, 'common.time.hoursAgo', { n: h });
  const d = Math.round(h / 24);
  if (d < 30) return translate(locale, 'common.time.daysAgo', { n: d });
  return new Date(iso).toLocaleDateString(LOCALE_TAGS[locale]);
}

export function percent(n: number, d: number): string {
  return d > 0 ? `${Math.round((n / d) * 100)}%` : '—';
}
