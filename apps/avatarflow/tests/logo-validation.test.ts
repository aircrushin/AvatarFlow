import { describe, it, expect, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import { sanitizeLogoSvg, validateLogoBytes } from '../src/lib/media/logo-validation';

describe('logo validation', () => {
  it('validates PNG magic bytes', () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    expect(validateLogoBytes(png, 'image/png')).toBe(true);
    expect(validateLogoBytes(Buffer.from('not-a-png'), 'image/png')).toBe(false);
  });

  it('validates JPEG and WebP magic bytes', () => {
    expect(validateLogoBytes(Buffer.from([0xff, 0xd8, 0xff, 0xe0]), 'image/jpeg')).toBe(true);
    expect(validateLogoBytes(Buffer.from('RIFF1234WEBP....'), 'image/webp')).toBe(true);
    expect(validateLogoBytes(Buffer.from('RIFF1234AVI ....'), 'image/webp')).toBe(false);
  });

  it('rejects SVGs with script tags or onload handlers and sanitizes SVGs', () => {
    const clean = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><rect width="10" height="10"/></svg>');
    const evil = Buffer.from('<svg onload="alert(1)"><script>alert(1)</script></svg>');
    expect(validateLogoBytes(clean, 'image/svg+xml')).toBe(true);
    expect(validateLogoBytes(evil, 'image/svg+xml')).toBe(false);

    const sanitized = sanitizeLogoSvg(evil).toString('utf8');
    expect(sanitized).not.toContain('<script');
    expect(sanitized).not.toContain('onload');
  });
});
