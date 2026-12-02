import { NextResponse } from 'next/server';
import { apiError, clientIp, handleError } from '@/lib/api';
import { config } from '@/lib/config';
import { composePng, composeSvg } from '@/lib/dicebear/compose';
import { hashSeed, isStyleAllowed, newSeed } from '@/lib/dicebear/engine';
import { getServerTranslator } from '@/lib/i18n/server';
import { rateLimit } from '@/lib/rate-limit';
import { DEFAULT_THEME, type EventTheme } from '@/lib/types';
import { sandboxGenerateSchema } from '@/lib/validation';

export const runtime = 'nodejs';

/**
 * Public, stateless avatar composer for the /try interactive studio.
 * Uses the exact same composeSvg / composePng pipeline as live campaigns
 * without writing anything to the database or object storage.
 */
export async function POST(req: Request) {
  try {
    const t = await getServerTranslator();
    if (!rateLimit(`sandbox-gen:${clientIp(req)}`, config.limits.generatePerMinute, 60_000)) {
      return NextResponse.json(
        { error: t('api.error.rateLimited'), retryAfterSeconds: 60 },
        { status: 429, headers: { 'Retry-After': '60' } },
      );
    }

    const body = await req.json();
    const parsed = sandboxGenerateSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(t('api.invalidParams'), 400);
    }
    const input = parsed.data;
    if (!isStyleAllowed(input.styleName)) {
      return apiError(t('common.error.styleNotAllowed'), 400);
    }

    const seed = input.seed?.trim() || newSeed();
    const theme: EventTheme = {
      ...DEFAULT_THEME,
      ...input.theme,
      logoUrl: null,
    };
    const seedHeader = hashSeed(seed).slice(0, 12);

    if (input.format === 'svg') {
      const svg = composeSvg({
        theme,
        styleName: input.styleName,
        seed,
        size: input.size,
        options: input.options,
      });
      return new NextResponse(svg, {
        headers: {
          'Content-Type': 'image/svg+xml; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
          'X-Seed-Id': seedHeader,
        },
      });
    }

    const png = await composePng({
      theme,
      styleName: input.styleName,
      seed,
      size: input.size,
      options: input.options,
    });
    return new NextResponse(new Uint8Array(png), {
      headers: {
        'Content-Type': 'image/png',
        'Content-Length': String(png.length),
        'Cache-Control': 'no-store',
        'X-Seed-Id': seedHeader,
      },
    });
  } catch (err) {
    return handleError(err);
  }
}
