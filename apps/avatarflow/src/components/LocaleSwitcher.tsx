'use client';

import { usePathname, useRouter } from 'next/navigation';
import { LOCALES, LOCALE_NAMES, type Locale } from '@/lib/i18n';
import { isMarketingUrl, localizedClientPath } from '@/lib/i18n/urls';
import { useI18n } from './I18nProvider';

type Props = {
  /** `floating` pins the switcher to the top-right corner of the viewport. */
  variant?: 'inline' | 'floating';
  style?: React.CSSProperties;
};

function GlobeIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.4 3.8 5.4 3.8 9S14.5 18.6 12 21c-2.5-2.4-3.8-5.4-3.8-9S9.5 5.4 12 3Z" />
    </svg>
  );
}

export default function LocaleSwitcher({ variant = 'inline', style }: Props) {
  const { locale, setLocale, t } = useI18n();
  const pathname = usePathname() || '/';
  const router = useRouter();

  const handleChange = (next: Locale) => {
    if (next === locale) return;
    if (isMarketingUrl(pathname)) {
      // Marketing pages use indexable URL locales instead of cookies.
      router.push(localizedClientPath(next, pathname));
      return;
    }
    setLocale(next);
  };

  return (
    <label
      className={`locale-switcher${variant === 'floating' ? ' locale-switcher-floating' : ''}`}
      style={style}
      aria-label={t('common.switchLanguage')}
    >
      <GlobeIcon />
      <select value={locale} onChange={(event) => handleChange(event.target.value as Locale)} aria-label={t('common.language')}>
        {LOCALES.map((value) => (
          <option key={value} value={value}>
            {LOCALE_NAMES[value]}
          </option>
        ))}
      </select>
    </label>
  );
}
