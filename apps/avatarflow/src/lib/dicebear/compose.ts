import 'server-only';
import type { EventTheme } from '@/lib/types';
import { loadCjkFontForText } from '@/lib/media/cjk-font';
import { svgToPng } from '@/lib/media/image-codec';
import { renderAvatarSvg } from './engine';

export interface ComposeInput {
  theme: EventTheme;
  styleName: string;
  seed: string;
  size: number;
  options?: Record<string, string | number | boolean>;
}

/** Canonical coordinate space shared by SVG preview and PNG export. */
const CANVAS_SIZE = 1024;
const STICKER_FONT_FAMILY =
  "'Geist', 'Noto Sans SC', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function clampBorderRadiusPct(options?: Record<string, string | number | boolean>): number {
  const raw = options?.borderRadius;
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 0;
  return Math.max(0, Math.min(50, raw));
}

/** Scales sticker text down cleanly so long 25-40 char Chinese slogans never clip. */
function stickerFontSize(text: string): number {
  let units = 0;
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0;
    units += cp > 0x7f ? 1 : 0.58;
  }
  if (units <= 0) return 46;
  return Math.min(46, Math.max(22, Math.floor(940 / units)));
}

function stickerGroup(theme: EventTheme): string {
  const text = theme.stickerEnabled ? theme.stickerText.trim().slice(0, 40) : '';
  if (!text) return '';
  const barHeight = Math.round(CANVAS_SIZE * 0.11);
  const barY = CANVAS_SIZE - barHeight;
  const textY = barY + barHeight / 2;
  const fontSize = stickerFontSize(text);
  return `<g><rect x="0" y="${barY}" width="${CANVAS_SIZE}" height="${barHeight}" fill="${escapeXml(theme.primaryColor)}" opacity="0.95"/><text x="${CANVAS_SIZE / 2}" y="${textY}" font-family="${escapeXml(STICKER_FONT_FAMILY)}" font-size="${fontSize}" font-weight="600" fill="#FFFFFF" text-anchor="middle" dominant-baseline="central">${escapeXml(text)}</text></g>`;
}

function borderElement(theme: EventTheme, clipRx: number): string {
  if (!theme.borderEnabled || theme.borderWidth <= 0) return '';
  const bw = theme.borderWidth;
  const maxRx = (CANVAS_SIZE - bw) / 2;
  const rx = clipRx > 0
    ? Math.max(0, Math.min(maxRx, clipRx - bw / 2))
    : Math.round(CANVAS_SIZE * 0.04);
  return `<rect x="${bw / 2}" y="${bw / 2}" width="${CANVAS_SIZE - bw}" height="${CANVAS_SIZE - bw}" rx="${rx}" fill="none" stroke="${escapeXml(theme.borderColor)}" stroke-width="${bw}"/>`;
}

/**
 * Builds the complete branded avatar SVG (avatarBackground -> DiceBear avatar
 * -> bottom sticker -> brand border) in a canonical 1024x1024 coordinate space.
 * Both the live preview (SVG) and the final download (PNG) render from this
 * exact same composition so preview and export are always WYSIWYG.
 */
export function composeSvg(input: ComposeInput): string {
  const { theme, styleName, seed, size, options } = input;
  const avatarSvg = renderAvatarSvg({
    styleName,
    seed,
    size: CANVAS_SIZE,
    options,
    backgroundColor: theme.avatarBackground,
  }).replace(/^<\?xml[^>]*\?>\s*/i, '');

  const radiusPct = clampBorderRadiusPct(options);
  const clipRx = (CANVAS_SIZE * radiusPct) / 100;
  const sticker = stickerGroup(theme);
  const border = borderElement(theme, clipRx);

  const defs = clipRx > 0
    ? `<defs><clipPath id="avatarflowCanvasClip"><rect width="${CANVAS_SIZE}" height="${CANVAS_SIZE}" rx="${clipRx}" ry="${clipRx}"/></clipPath></defs>`
    : '';
  const body = clipRx > 0
    ? `<g clip-path="url(#avatarflowCanvasClip)">${avatarSvg}${sticker}</g>`
    : `${avatarSvg}${sticker}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${CANVAS_SIZE} ${CANVAS_SIZE}">${defs}${body}${border}</svg>`;
}

/** Renders the full branded composition directly to PNG in a single WASM pass. */
export async function composePng(input: ComposeInput): Promise<Buffer> {
  const svg = composeSvg(input);
  const stickerText = input.theme.stickerEnabled ? input.theme.stickerText.trim().slice(0, 40) : '';
  const cjkFont = stickerText ? await loadCjkFontForText(stickerText) : null;
  return svgToPng(
    svg,
    input.size,
    cjkFont ? { extraFonts: [cjkFont.bytes], sansSerifFamily: cjkFont.family } : undefined,
  );
}
