import 'server-only';

/**
 * On-demand CJK font loader for resvg-wasm on Cloudflare Workers.
 *
 * Workers have no system fonts and cannot bundle a 15MB full CJK font without
 * blowing the bundle/memory budget. Instead, when a brand sticker contains
 * non-ASCII characters we request a tiny dynamic TTF subset (~5-30 KB) from
 * Google Fonts CSS2 (with a China-accessible mirror fallback) containing ONLY
 * the exact characters in the sticker, and cache it in memory per isolate.
 */

export interface LoadedFont {
  bytes: Uint8Array;
  family: string;
}

export interface LoadCjkFontOptions {
  fetchImpl?: typeof fetch;
  allowLocalFallback?: boolean;
  timeoutMs?: number;
}

const MAX_CACHE_ENTRIES = 64;
const MAX_FONT_BYTES = 2 * 1024 * 1024;
const DEFAULT_TIMEOUT_MS = 3500;
const SC_FAMILY = 'Noto Sans SC';
const JP_FAMILY = 'Noto Sans JP';

/** Hiragana / Katakana mean the sticker needs Japanese glyph forms. */
const KANA_PATTERN = /[\u3040-\u30ff]/;

function fontFamilyForText(text: string): string {
  return KANA_PATTERN.test(text) ? JP_FAMILY : SC_FAMILY;
}

const CSS_ENDPOINTS = [
  'https://fonts.googleapis.com/css2',
  'https://fonts.loli.net/css2',
] as const;

const ALLOWED_FONT_HOSTS = new Set([
  'fonts.gstatic.com',
  'gstatic.loli.net',
  'fonts.loli.net',
]);

const LOCAL_FALLBACK_FONTS: Array<{ path: string; family: string }> = [
  // Windows — Chinese
  { path: 'C:/Windows/Fonts/Dengb.ttf', family: SC_FAMILY },
  { path: 'C:/Windows/Fonts/Deng.ttf', family: SC_FAMILY },
  { path: 'C:/Windows/Fonts/simhei.ttf', family: 'SimHei' },
  // Windows — Japanese
  { path: 'C:/Windows/Fonts/YuGothM.ttc', family: 'Yu Gothic' },
  { path: 'C:/Windows/Fonts/meiryo.ttc', family: 'Meiryo' },
  // Linux
  { path: '/usr/share/fonts/truetype/noto/NotoSansSC-SemiBold.ttf', family: SC_FAMILY },
  { path: '/usr/share/fonts/truetype/noto/NotoSansSC-Regular.ttf', family: SC_FAMILY },
  { path: '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', family: 'Noto Sans CJK SC' },
  { path: '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc', family: 'Noto Sans CJK SC' },
  { path: '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc', family: 'WenQuanYi Zen Hei' },
  // macOS — Chinese
  { path: '/System/Library/Fonts/PingFang.ttc', family: 'PingFang SC' },
  { path: '/System/Library/Fonts/STHeiti Medium.ttc', family: 'Heiti SC' },
  // macOS — Japanese
  { path: '/System/Library/Fonts/ヒラギノ角ゴシック W3.ttc', family: 'Hiragino Sans' },
  { path: '/System/Library/Fonts/Hiragino Sans.ttc', family: 'Hiragino Sans' },
];

const cache = new Map<string, LoadedFont>();
const inFlight = new Map<string, Promise<LoadedFont | null>>();
let localFontCache: LoadedFont | null | undefined;

/** Returns deduplicated, sorted non-ASCII characters in `text`, or empty string. */
export function extractNonAsciiChars(text: string): string {
  const seen = new Set<string>();
  for (const ch of text) {
    const cp = ch.codePointAt(0);
    if (cp !== undefined && cp > 0x7f) seen.add(ch);
  }
  if (seen.size === 0) return '';
  return Array.from(seen).sort().join('');
}

/**
 * Extracts the first allowed HTTPS TrueType/OpenType font URL from a CSS2 response.
 * Note: Google Fonts dynamic subset URLs use `/l/font?kit=...` without a `.ttf`
 * extension and advertise their type via `format('truetype')` / `format('opentype')`.
 */
export function parseFontUrlFromCss(css: string): string | null {
  const regex =
    /url\(\s*['"]?(https:\/\/[^)'"\s]+)['"]?\s*\)(?:\s*format\(\s*['"]([^)'"]+)['"]\s*\))?/gi;
  for (const match of css.matchAll(regex)) {
    const candidate = match[1];
    const format = match[2]?.toLowerCase();
    if (!candidate) continue;
    if (format && format !== 'truetype' && format !== 'opentype') continue;
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol !== 'https:' || !ALLOWED_FONT_HOSTS.has(parsed.hostname)) {
        continue;
      }
      if (!format && !/\.(?:ttf|otf)$/i.test(parsed.pathname)) {
        continue;
      }
      return candidate;
    } catch {
      continue;
    }
  }
  return null;
}

function isValidSfnt(bytes: Uint8Array): boolean {
  if (bytes.length < 256 || bytes.length > MAX_FONT_BYTES) return false;
  // TrueType (00 01 00 00), Apple TrueType ('true'), OpenType CFF ('OTTO')
  const b0 = bytes[0];
  const b1 = bytes[1];
  const b2 = bytes[2];
  const b3 = bytes[3];
  const isTtf = b0 === 0x00 && b1 === 0x01 && b2 === 0x00 && b3 === 0x00;
  const isOtto = b0 === 0x4f && b1 === 0x54 && b2 === 0x54 && b3 === 0x4f;
  const isTrue = b0 === 0x74 && b1 === 0x72 && b2 === 0x75 && b3 === 0x65;
  return isTtf || isOtto || isTrue;
}

async function fetchWithTimeout(
  fetchImpl: typeof fetch,
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchImpl(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchSubsetFromEndpoint(
  endpoint: string,
  chars: string,
  fetchImpl: typeof fetch,
  timeoutMs: number,
  family: string,
): Promise<LoadedFont | null> {
  const familyParam = family === JP_FAMILY ? 'Noto+Sans+JP' : 'Noto+Sans+SC';
  const cssUrl = `${endpoint}?family=${familyParam}:wght@600&text=${encodeURIComponent(chars)}`;
  // Legacy UA instructs Google Fonts CSS2 to serve TrueType (.ttf) instead of WOFF2,
  // because resvg-wasm reads TTF/OTF buffers directly.
  const cssRes = await fetchWithTimeout(
    fetchImpl,
    cssUrl,
    { headers: { 'User-Agent': 'Mozilla/4.0' } },
    timeoutMs,
  );
  if (!cssRes.ok) return null;
  const css = await cssRes.text();
  const fontUrl = parseFontUrlFromCss(css);
  if (!fontUrl) return null;

  const fontRes = await fetchWithTimeout(
    fetchImpl,
    fontUrl,
    { headers: { 'User-Agent': 'Mozilla/4.0' } },
    timeoutMs,
  );
  if (!fontRes.ok) return null;
  const bytes = new Uint8Array(await fontRes.arrayBuffer());
  if (!isValidSfnt(bytes)) return null;
  return { bytes, family };
}

async function loadLocalFallbackFont(japanese: boolean): Promise<LoadedFont | null> {
  if (localFontCache !== undefined) return localFontCache;
  try {
    const { readFile } = await import('node:fs/promises');
    const candidates = japanese
      ? [...LOCAL_FALLBACK_FONTS].reverse()
      : LOCAL_FALLBACK_FONTS;
    for (const candidate of candidates) {
      try {
        const buf = await readFile(/* turbopackIgnore: true */ candidate.path);
        if (buf.length > 0) {
          localFontCache = { bytes: new Uint8Array(buf), family: candidate.family };
          return localFontCache;
        }
      } catch {
        // Try next path.
      }
    }
  } catch {
    // fs unavailable (e.g. Cloudflare Workers runtime).
  }
  localFontCache = null;
  return null;
}

function remember(key: string, font: LoadedFont): void {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, font);
}

/**
 * Loads a CJK font covering all non-ASCII characters in `text`.
 * Returns null when `text` is pure ASCII or when no CJK font can be obtained.
 */
export async function loadCjkFontForText(
  text: string,
  options: LoadCjkFontOptions = {},
): Promise<LoadedFont | null> {
  const chars = extractNonAsciiChars(text);
  if (!chars) return null;

  const family = fontFamilyForText(text);
  const cached = cache.get(chars);
  if (cached) return cached;

  const useDefaultFetch = !options.fetchImpl;
  if (useDefaultFetch) {
    const pending = inFlight.get(chars);
    if (pending) return pending;
  }

  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const allowLocalFallback = options.allowLocalFallback ?? true;

  const task = (async (): Promise<LoadedFont | null> => {
    for (const endpoint of CSS_ENDPOINTS) {
      try {
        const loaded = await fetchSubsetFromEndpoint(endpoint, chars, fetchImpl, timeoutMs, family);
        if (loaded) {
          remember(chars, loaded);
          return loaded;
        }
      } catch {
        // Try next mirror or fallback.
      }
    }
    if (allowLocalFallback) {
      return loadLocalFallbackFont(family === JP_FAMILY);
    }
    return null;
  })();

  if (useDefaultFetch) {
    inFlight.set(chars, task);
    try {
      return await task;
    } finally {
      inFlight.delete(chars);
    }
  }
  return task;
}

/** Clears in-memory font caches (intended for unit tests). */
export function clearCjkFontCache(): void {
  cache.clear();
  inFlight.clear();
  localFontCache = undefined;
}
