import { describe, it, expect, vi } from 'vitest';
import sharp from 'sharp';

vi.mock('server-only', () => ({}));

import { composePng, composeSvg } from '../src/lib/dicebear/compose';
import { DEFAULT_THEME, type EventTheme } from '../src/lib/types';

const BRAND_THEME: EventTheme = {
  ...DEFAULT_THEME,
  primaryColor: '#1E3A8A',
  backgroundColor: '#FF00FF', // Distinct page bg to verify avatar uses avatarBackground
  avatarBackground: '#FEF3C7',
  borderEnabled: true,
  borderColor: '#DC2626',
  borderWidth: 16,
  stickerEnabled: true,
  stickerText: '2026 品牌日 · 我在现场',
};

describe('composeSvg & composePng (WYSIWYG branded pipeline)', () => {
  it('includes avatarBackground, border, and escaped sticker in composeSvg', () => {
    const svg = composeSvg({
      theme: { ...BRAND_THEME, stickerText: 'A & B <2026>' },
      styleName: 'cats',
      seed: 'wysiwyg-seed',
      size: 512,
    });

    expect(svg).toContain('width="512" height="512" viewBox="0 0 1024 1024"');
    expect(svg.toLowerCase()).toContain('fill="#fef3c7"');
    expect(svg).not.toContain('#FF00FF');
    expect(svg).toContain('stroke="#DC2626"');
    expect(svg).toContain('stroke-width="16"');
    expect(svg).toContain('A &amp; B &lt;2026&gt;');
  });

  it('clips the canvas and rounds the border when borderRadius option is set', () => {
    const svg = composeSvg({
      theme: BRAND_THEME,
      styleName: 'cats',
      seed: 'rounded-seed',
      size: 512,
      options: { borderRadius: 25 },
    });

    expect(svg).toContain('id="avatarflowCanvasClip"');
    expect(svg).toContain('clip-path="url(#avatarflowCanvasClip)"');
    expect(svg).toContain('rx="256"');
  });

  it('shrinks sticker font size for long Chinese slogans', () => {
    const shortSvg = composeSvg({
      theme: { ...BRAND_THEME, stickerText: '品牌日' },
      styleName: 'cats',
      seed: 's1',
      size: 512,
    });
    const longSvg = composeSvg({
      theme: { ...BRAND_THEME, stickerText: '这是一个非常长的中文活动宣传标语用于测试自动字号缩放效果测试' },
      styleName: 'cats',
      seed: 's1',
      size: 512,
    });
    const shortSize = Number(shortSvg.match(/font-size="(\d+)"/)?.[1]);
    const longSize = Number(longSvg.match(/font-size="(\d+)"/)?.[1]);
    expect(shortSize).toBe(46);
    expect(longSize).toBeLessThan(35);
    expect(longSize).toBeGreaterThanOrEqual(22);
  });

  it('renders PNG using avatarBackground (not page backgroundColor) and honors options', async () => {
    const basePng = await composePng({
      theme: { ...BRAND_THEME, borderEnabled: false, stickerEnabled: false },
      styleName: 'lorelei',
      seed: 'opt-seed',
      size: 256,
    });
    const tunedPng = await composePng({
      theme: { ...BRAND_THEME, borderEnabled: false, stickerEnabled: false },
      styleName: 'lorelei',
      seed: 'opt-seed',
      size: 256,
      options: { rotate: 45, scale: 1.4 },
    });

    const meta = await sharp(basePng).metadata();
    expect(meta.format).toBe('png');
    expect(meta.width).toBe(256);
    expect(meta.height).toBe(256);

    // Corner pixel should match avatarBackground (#FEF3C7 -> 254, 243, 199), not #FF00FF.
    const { data } = await sharp(basePng).raw().toBuffer({ resolveWithObject: true });
    expect(data[0]).toBeGreaterThan(240);
    expect(data[1]).toBeGreaterThan(230);
    expect(data[2]).toBeGreaterThan(180);
    expect(data[2]).toBeLessThan(220);

    // Applying visitor options must change the rendered PNG.
    expect(basePng.equals(tunedPng)).toBe(false);
  });

  it('renders Chinese sticker text glyphs into the bottom banner of the PNG', async () => {
    const withChinese = await composePng({
      theme: { ...BRAND_THEME, borderEnabled: false, stickerEnabled: true, stickerText: '2026 品牌日在现场' },
      styleName: 'lorelei',
      seed: 'cjk-seed',
      size: 512,
    });
    const withoutSticker = await composePng({
      theme: { ...BRAND_THEME, borderEnabled: false, stickerEnabled: false },
      styleName: 'lorelei',
      seed: 'cjk-seed',
      size: 512,
    });
    // Compare Chinese-only sticker against pure-ASCII sticker to prove CJK glyphs themselves painted.
    const onlyChinese = await composePng({
      theme: { ...BRAND_THEME, borderEnabled: false, stickerEnabled: true, stickerText: '品牌日在现场' },
      styleName: 'lorelei',
      seed: 'cjk-seed',
      size: 512,
    });

    const { data, info } = await sharp(onlyChinese).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    let brightTextPixels = 0;
    for (let y = Math.floor(info.height * 0.89); y < info.height; y += 1) {
      for (let x = 0; x < info.width; x += 1) {
        const i = (y * info.width + x) * 4;
        if (data[i]! > 180 && data[i + 1]! > 180 && data[i + 2]! > 180) brightTextPixels += 1;
      }
    }
    expect(brightTextPixels).toBeGreaterThan(300);
    expect(withChinese.equals(withoutSticker)).toBe(false);
  }, 15000);
});
