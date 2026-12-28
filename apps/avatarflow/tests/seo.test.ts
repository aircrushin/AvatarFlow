import { describe, it, expect } from 'vitest';
import { isMarketingUrl, localizedClientPath, localizedHref, parseUrlLocale } from '../src/lib/i18n/urls';
import {
  alternatesFor,
  INDEXABLE_DEMO_SLUGS,
  isIndexableDemo,
  jsonLd,
  localizedUrl,
  SITE_URL,
} from '../src/lib/seo';

describe('multilingual SEO URLs', () => {
  it('keeps English on clean URLs and prefixes zh / ja', () => {
    expect(localizedHref('en', '/')).toBe('/');
    expect(localizedHref('en', '/try')).toBe('/try');
    expect(localizedHref('zh', '/')).toBe('/zh');
    expect(localizedHref('zh', '/try')).toBe('/zh/try');
    expect(localizedHref('ja', '/showcase')).toBe('/ja/showcase');
    expect(localizedUrl('zh', '/')).toBe(`${SITE_URL}/zh`);
    expect(localizedUrl('ja', '/try')).toBe(`${SITE_URL}/ja/try`);
  });

  it('emits complete hreflang clusters with x-default', () => {
    const alternates = alternatesFor('zh', '/try');
    expect(alternates.canonical).toBe(`${SITE_URL}/zh/try`);
    expect(alternates.languages).toEqual({
      en: `${SITE_URL}/try`,
      zh: `${SITE_URL}/zh/try`,
      ja: `${SITE_URL}/ja/try`,
      'x-default': `${SITE_URL}/try`,
    });
  });

  it('parses and switches marketing URLs while leaving other routes intact', () => {
    expect(parseUrlLocale('/zh/try')).toEqual({ locale: 'zh', cleanPath: '/try' });
    expect(parseUrlLocale('/ja')).toEqual({ locale: 'ja', cleanPath: '/' });
    expect(parseUrlLocale('/showcase')).toEqual({ locale: 'en', cleanPath: '/showcase' });
    expect(isMarketingUrl('/zh/showcase')).toBe(true);
    expect(isMarketingUrl('/e/product-hunt-launch')).toBe(false);
    expect(localizedClientPath('ja', '/zh/try')).toBe('/ja/try');
    expect(localizedClientPath('zh', '/e/product-hunt-launch')).toBe('/e/product-hunt-launch');
  });
});

describe('indexing policy and structured data', () => {
  it('only allows curated demo campaigns to be indexed', () => {
    expect(INDEXABLE_DEMO_SLUGS).toHaveLength(3);
    for (const slug of INDEXABLE_DEMO_SLUGS) {
      expect(isIndexableDemo(slug)).toBe(true);
    }
    expect(isIndexableDemo('some-user-event')).toBe(false);
  });

  it('escapes angle brackets in JSON-LD', () => {
    expect(jsonLd({ name: '</script><script>alert(1)</script>' })).not.toContain('</script>');
    expect(jsonLd({ name: '<b>' })).toContain('\\u003cb>');
  });
});
