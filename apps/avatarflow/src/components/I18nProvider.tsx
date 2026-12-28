'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  createTranslator,
  detectLocale,
  isLocale,
  localeCookieValue,
  LOCALE_COOKIE,
  LOCALE_STORAGE_KEY,
  LOCALE_TAGS,
  type Locale,
  type Translator,
} from '@/lib/i18n';

type I18nValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: Translator;
};

type Props = {
  locale: Locale;
  /** When the URL determines the locale, never let a stale cookie override it. */
  urlLocked?: boolean;
  children: React.ReactNode;
};

const I18nContext = createContext<I18nValue | null>(null);

function readCookieLocale(): Locale | null {
  const prefix = `${LOCALE_COOKIE}=`;
  const entry = document.cookie.split(';').map((item) => item.trim()).find((item) => item.startsWith(prefix));
  const value = entry?.slice(prefix.length);
  return isLocale(value) ? value : null;
}

function readStoredLocale(): Locale | null {
  try {
    const value = localStorage.getItem(LOCALE_STORAGE_KEY);
    return isLocale(value) ? value : null;
  } catch {
    return null;
  }
}

export function I18nProvider({ locale, urlLocked = false, children }: Props) {
  const [current, setCurrent] = useState<Locale>(locale);
  const router = useRouter();

  const applyLocale = useCallback(
    (next: Locale, refresh: boolean) => {
      try {
        localStorage.setItem(LOCALE_STORAGE_KEY, next);
      } catch {
        // Private mode / disabled storage: the cookie is enough.
      }
      document.cookie = localeCookieValue(next);
      setCurrent(next);
      document.documentElement.lang = LOCALE_TAGS[next];
      if (refresh) router.refresh();
    },
    [router],
  );

  // Keep client state in sync with server-rendered locale after URL navigation.
  useEffect(() => {
    setCurrent(locale);
    document.documentElement.lang = LOCALE_TAGS[locale];
  }, [locale]);

  // On URL-locked marketing pages the URL is authoritative; elsewhere reconcile
  // server-rendered locale with browser preference once on mount.
  useEffect(() => {
    if (urlLocked) {
      try {
        localStorage.setItem(LOCALE_STORAGE_KEY, locale);
      } catch {
        // Ignore storage failures.
      }
      return;
    }
    const fromCookie = readCookieLocale();
    const fromStorage = readStoredLocale();
    const preferred = fromCookie ?? fromStorage ?? detectLocale(navigator.language);
    if (preferred !== locale) {
      applyLocale(preferred, true);
      return;
    }
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, preferred);
    } catch {
      // Ignore storage failures.
    }
    document.documentElement.lang = LOCALE_TAGS[preferred];
  }, [applyLocale, locale, urlLocked]);

  const value = useMemo<I18nValue>(
    () => ({
      locale: current,
      setLocale: (next: Locale) => {
        if (next === current) return;
        applyLocale(next, true);
      },
      t: createTranslator(current),
    }),
    [applyLocale, current],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const context = useContext(I18nContext);
  if (!context) throw new Error('useI18n must be used inside <I18nProvider>');
  return context;
}
