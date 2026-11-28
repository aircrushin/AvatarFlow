import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import {
  clearCjkFontCache,
  extractNonAsciiChars,
  loadCjkFontForText,
  parseFontUrlFromCss,
} from '../src/lib/media/cjk-font';

function fakeTtfBytes(length = 512): Uint8Array<ArrayBuffer> {
  const buf = new Uint8Array(length);
  // TrueType sfnt signature: 00 01 00 00
  buf[0] = 0x00;
  buf[1] = 0x01;
  buf[2] = 0x00;
  buf[3] = 0x00;
  return buf;
}

describe('cjk-font subset loader', () => {
  beforeEach(() => {
    clearCjkFontCache();
  });

  it('extracts sorted unique non-ASCII characters and skips pure ASCII', () => {
    expect(extractNonAsciiChars('Hello 2026!')).toBe('');
    expect(extractNonAsciiChars('2026 品牌日 · 品牌')).toBe('·品日牌');
  });

  it('parses only allowed HTTPS TTF/OTF URLs from CSS2 (including extensionless /l/font subsets)', () => {
    const subsetCss = `@font-face { src: url(https://fonts.gstatic.com/l/font?kit=abc&v=v41) format('truetype'); }`;
    expect(parseFontUrlFromCss(subsetCss)).toBe('https://fonts.gstatic.com/l/font?kit=abc&v=v41');

    const goodCss = `@font-face { src: url(https://fonts.gstatic.com/s/notosanssc/v40/abc.ttf) format('truetype'); }`;
    expect(parseFontUrlFromCss(goodCss)).toBe('https://fonts.gstatic.com/s/notosanssc/v40/abc.ttf');

    const loliCss = `@font-face { src: url('https://fonts.loli.net/s/notosanssc/v40/abc.otf') format('opentype'); }`;
    expect(parseFontUrlFromCss(loliCss)).toBe('https://fonts.loli.net/s/notosanssc/v40/abc.otf');

    const woff2Css = `@font-face { src: url(https://fonts.gstatic.com/s/notosanssc/v40/abc.woff2) format('woff2'); }`;
    expect(parseFontUrlFromCss(woff2Css)).toBeNull();

    const untrustedCss = `@font-face { src: url(https://evil.example.com/font.ttf) format('truetype'); }`;
    expect(parseFontUrlFromCss(untrustedCss)).toBeNull();
  });

  it('returns null without fetching for pure ASCII text', async () => {
    const fetchMock = vi.fn();
    const res = await loadCjkFontForText('AvatarFlow 2026', {
      fetchImpl: fetchMock as unknown as typeof fetch,
      allowLocalFallback: false,
    });
    expect(res).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('fetches, validates, and caches subset fonts and falls back to mirror', async () => {
    const ttf = fakeTtfBytes();
    const fetchMock = vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      if (url.startsWith('https://fonts.googleapis.com/')) {
        return new Response('blocked', { status: 503 });
      }
      if (url.startsWith('https://fonts.loli.net/css2')) {
        return new Response(
          `@font-face { src: url(https://fonts.loli.net/s/notosanssc/v40/sub.ttf) format('truetype'); }`,
          { status: 200 },
        );
      }
      if (url === 'https://fonts.loli.net/s/notosanssc/v40/sub.ttf') {
        return new Response(ttf, { status: 200 });
      }
      return new Response('not found', { status: 404 });
    });

    const first = await loadCjkFontForText('2026 品牌日', {
      fetchImpl: fetchMock as unknown as typeof fetch,
      allowLocalFallback: false,
    });
    expect(first?.family).toBe('Noto Sans SC');
    expect(first?.bytes.length).toBe(ttf.length);
    expect(fetchMock).toHaveBeenCalledTimes(3);

    // Same non-ASCII characters in a different order hit the in-memory cache.
    const second = await loadCjkFontForText('日牌品!', {
      fetchImpl: fetchMock as unknown as typeof fetch,
      allowLocalFallback: false,
    });
    expect(second).toBe(first);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('uses the Japanese subset family when the sticker contains kana', async () => {
    const ttf = fakeTtfBytes();
    const fetchMock = vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      if (url.includes('family=Noto+Sans+JP')) {
        return new Response(
          `@font-face { src: url(https://fonts.gstatic.com/s/notosansjp/v40/sub.ttf) format('truetype'); }`,
          { status: 200 },
        );
      }
      if (url === 'https://fonts.gstatic.com/s/notosansjp/v40/sub.ttf') {
        return new Response(ttf, { status: 200 });
      }
      return new Response('not found', { status: 404 });
    });

    const font = await loadCjkFontForText('ブランド', {
      fetchImpl: fetchMock as unknown as typeof fetch,
      allowLocalFallback: false,
    });
    expect(font?.family).toBe('Noto Sans JP');
  });

  it('returns null cleanly when all mirrors fail and local fallback is disabled', async () => {
    const fetchMock = vi.fn(async () => new Response('down', { status: 500 }));
    const res = await loadCjkFontForText('测试中文', {
      fetchImpl: fetchMock as unknown as typeof fetch,
      allowLocalFallback: false,
    });
    expect(res).toBeNull();
  });
});
