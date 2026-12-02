import 'server-only';
import { cookies, headers } from 'next/headers';
import {
  createTranslator,
  isLocale,
  LOCALE_COOKIE,
  parseAcceptLanguage,
  type Locale,
  type Translator,
} from './index';

/**
 * Read the active locale on the server.
 * Priority: explicit locale cookie -> Accept-Language header -> DEFAULT_LOCALE (en).
 */
export async function getServerLocale(): Promise<Locale> {
  const store = await cookies();
  const value = store.get(LOCALE_COOKIE)?.value;
  if (isLocale(value)) return value;
  const headerStore = await headers();
  return parseAcceptLanguage(headerStore.get('accept-language'));
}

export async function getServerTranslator(): Promise<Translator> {
  return createTranslator(await getServerLocale());
}
