import type { Locale } from './types';

/**
 * Define a message namespace. The Chinese dictionary is the key source;
 * English and Japanese must provide every key with a string value.
 */
export function defineMessages<Zh extends Record<string, string>>(messages: {
  zh: Zh;
  en: Record<keyof Zh, string>;
  ja: Record<keyof Zh, string>;
}): { zh: Zh; en: Record<keyof Zh, string>; ja: Record<keyof Zh, string> } {
  return messages;
}

export type MessagesOf<T extends { zh: Record<string, string> }> = T['zh'];
