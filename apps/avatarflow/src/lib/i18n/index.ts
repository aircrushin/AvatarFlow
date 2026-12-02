import { adminMessages } from './messages/admin';
import { apiMessages } from './messages/api';
import { common } from './messages/common';
import { publicMessages } from './messages/public';
import type { Locale } from './types';

const dictionaries = {
  zh: { ...common.zh, ...publicMessages.zh, ...adminMessages.zh, ...apiMessages.zh },
  en: { ...common.en, ...publicMessages.en, ...adminMessages.en, ...apiMessages.en },
  ja: { ...common.ja, ...publicMessages.ja, ...adminMessages.ja, ...apiMessages.ja },
};

/** Union of every key defined in the Chinese source dictionaries. */
export type MessageKey = keyof (typeof dictionaries)['zh'];
export type Translator = (key: MessageKey, values?: Record<string, string | number>) => string;

export function getMessages(locale: Locale): Record<MessageKey, string> {
  return dictionaries[locale];
}

/** Translate a key, interpolating {name} placeholders. Missing keys fall back to zh. */
export function translate(
  locale: Locale,
  key: MessageKey,
  values?: Record<string, string | number>,
): string {
  const template = dictionaries[locale][key] ?? dictionaries.zh[key] ?? String(key);
  if (!values) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = values[name];
    return value === undefined ? match : String(value);
  });
}

export function createTranslator(locale: Locale): Translator {
  return (key, values) => translate(locale, key, values);
}

export {
  DEFAULT_LOCALE,
  LOCALES,
  LOCALE_COOKIE,
  LOCALE_NAMES,
  LOCALE_STORAGE_KEY,
  LOCALE_TAGS,
  OG_LOCALES,
  detectLocale,
  parseAcceptLanguage,
  isLocale,
  localeCookieValue,
  type Locale,
} from './types';
