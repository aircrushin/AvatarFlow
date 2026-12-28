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

const URL_LOCALE_HEADER = 'x-avatarflow-locale';
const URL_LOCALE_LOCK_HEADER = 'x-avatarflow-url-locale';

/**
 * Read the active locale on the server.
 * Priority: URL-injected locale (marketing pages) -> locale cookie ->
 * Accept-Language header -> DEFAULT_LOCALE (en).
 */
export async function getServerLocale(): Promise<Locale> {
  const headerStore = await headers();
  const fromUrl = headerStore.get(URL_LOCALE_HEADER);
  if (isLocale(fromUrl)) return fromUrl;

  const store = await cookies();
  const value = store.get(LOCALE_COOKIE)?.value;
  if (isLocale(value)) return value;
  return parseAcceptLanguage(headerStore.get('accept-language'));
}

/** True when the active URL itself determines the locale (do not override from cookie). */
export async function isUrlLocaleLocked(): Promise<boolean> {
  const headerStore = await headers();
  return headerStore.get(URL_LOCALE_LOCK_HEADER) === '1';
}

export async function getServerTranslator(): Promise<Translator> {
  return createTranslator(await getServerLocale());
}
