import 'server-only';
import { cookies } from 'next/headers';
import { createTranslator, DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, type Locale, type Translator } from './index';

/** Read the persisted locale on the server. Safe in layouts, pages and route handlers. */
export async function getServerLocale(): Promise<Locale> {
  const store = await cookies();
  const value = store.get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

export async function getServerTranslator(): Promise<Translator> {
  return createTranslator(await getServerLocale());
}
