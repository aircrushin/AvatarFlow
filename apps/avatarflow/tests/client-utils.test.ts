import { describe, expect, it } from 'vitest';
import {
  cleanAvatarOptions,
  parseStoredOptions,
  readSvgResponse,
} from '../src/app/e/[slug]/create/client-utils';

describe('cleanAvatarOptions & parseStoredOptions', () => {
  it('keeps valid primitives and drops empty strings or NaN', () => {
    expect(
      cleanAvatarOptions({
        scale: 1.4,
        rotate: -15,
        borderRadius: 20,
        flip: 'horizontal',
        eyesVariant: 'happy',
        mouthVariant: '',
        badNum: Number.NaN,
      }),
    ).toEqual({
      scale: 1.4,
      rotate: -15,
      borderRadius: 20,
      flip: 'horizontal',
      eyesVariant: 'happy',
    });
  });

  it('round-trips serialized options from sessionStorage', () => {
    const raw = JSON.stringify({ scale: 1.2, eyesVariant: 'happy', empty: '' });
    expect(parseStoredOptions(raw)).toEqual({ scale: 1.2, eyesVariant: 'happy' });
  });

  it('returns an empty object for null, malformed JSON, or non-object payloads', () => {
    expect(parseStoredOptions(null)).toEqual({});
    expect(parseStoredOptions('not-json')).toEqual({});
    expect(parseStoredOptions('[1,2,3]')).toEqual({});
    expect(parseStoredOptions('42')).toEqual({});
  });
});

describe('readSvgResponse', () => {
  it('reads raw SVG text from a successful generate response', async () => {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"></svg>';
    const res = new Response(svg, {
      status: 200,
      headers: { 'Content-Type': 'image/svg+xml; charset=utf-8' },
    });
    expect(await readSvgResponse(res, 'Failed to generate')).toBe(svg);
  });

  it('surfaces the API error message from a JSON error response verbatim', async () => {
    const res = new Response(JSON.stringify({ error: '请求过于频繁，请稍后再试' }), {
      status: 429,
      headers: { 'Content-Type': 'application/json' },
    });
    await expect(readSvgResponse(res, 'Failed to generate')).rejects.toThrow(
      '请求过于频繁，请稍后再试',
    );
  });

  it('falls back to the supplied message for a non-JSON error body', async () => {
    const res = new Response('<html>bad gateway</html>', { status: 502 });
    await expect(readSvgResponse(res, 'Failed to generate')).rejects.toThrow(
      'Failed to generate',
    );
  });
});
