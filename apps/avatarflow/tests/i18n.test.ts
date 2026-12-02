import { describe, it, expect } from 'vitest';
import { DEFAULT_LOCALE, detectLocale, parseAcceptLanguage, translate } from '../src/lib/i18n';

describe('i18n locale detection', () => {
  it('defaults to English for global visitors and crawlers', () => {
    expect(DEFAULT_LOCALE).toBe('en');
    expect(detectLocale(undefined)).toBe('en');
    expect(detectLocale('fr-FR')).toBe('en');
  });

  it('parses Accept-Language with quality weights', () => {
    expect(parseAcceptLanguage('zh-CN,zh;q=0.9,en;q=0.8')).toBe('zh');
    expect(parseAcceptLanguage('ja,en-US;q=0.9,en;q=0.8')).toBe('ja');
    expect(parseAcceptLanguage('en-US,en;q=0.9,zh-CN;q=0.5')).toBe('en');
    expect(parseAcceptLanguage('fr-FR,de;q=0.9,zh-TW;q=0.7')).toBe('zh');
    expect(parseAcceptLanguage('es-ES;q=0.9,en;q=0.5,ja;q=0.8')).toBe('ja');
    expect(parseAcceptLanguage('fr-FR,es;q=0.9')).toBe('en');
    expect(parseAcceptLanguage(null)).toBe('en');
  });

  it('resolves new brand studio keys in all three locales', () => {
    expect(translate('en', 'public.home.cta.try')).toBe('Try Brand Studio');
    expect(translate('zh', 'public.home.cta.try')).toBe('免费在线体验');
    expect(translate('ja', 'public.home.cta.try')).toBe('無料でスタジオを体験');
    expect(translate('en', 'public.home.pricing.pilot.price')).toBe('$99');
  });
});
