import { NextResponse } from 'next/server';
import { apiError, clientIp, handleError } from '@/lib/api';
import { config } from '@/lib/config';
import { repos } from '@/lib/db';
import { composePng, composeSvg } from '@/lib/dicebear/compose';
import { hashSeed, isStyleAllowed, newSeed } from '@/lib/dicebear/engine';
import { canGenerate } from '@/lib/events';
import { rateLimit } from '@/lib/rate-limit';
import { generateSchema } from '@/lib/validation';
import { createTranslator } from '@/lib/i18n';
import { getServerLocale } from '@/lib/i18n/server';

export const runtime = 'nodejs';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const locale = await getServerLocale();
    const t = createTranslator(locale);
    const { slug } = await params;
    const ip = clientIp(req);
    if (!rateLimit(`gen:${ip}:${slug}`, config.limits.generatePerMinute)) {
      return NextResponse.json(
        { error: t('api.error.rateLimited'), retryAfterSeconds: 60 },
        { status: 429, headers: { 'Retry-After': '60' } },
      );
    }

    const body = await req.json();
    const parsed = generateSchema.safeParse(body);
    if (!parsed.success) return apiError(t('api.invalidParams'), 400);
    const input = parsed.data;

    // Whitelist check BEFORE any rendering. Never render a style not allowed.
    if (!isStyleAllowed(input.styleName)) return apiError(t('common.error.styleNotAllowed'), 400);

    const event = await repos().events.getBySlug(slug);
    if (!event) return apiError(t('api.event.notFound'), 404);

    // Style must be one the organizer enabled for this event.
    const styleEnabled = event.styles.some((s) => s.styleName === input.styleName);
    if (!styleEnabled) return apiError(t('api.style.notEnabled'), 400);

    const available = await canGenerate(event, locale);
    if (!available.ok) return apiError(available.reason, 403);

    // Client may pass a seed to reproduce an avatar; otherwise generate one.
    const seed = input.seed?.trim() || newSeed();

    if (input.format === 'svg') {
      const svg = composeSvg({
        theme: event.theme,
        styleName: input.styleName,
        seed,
        size: input.size,
        options: input.options,
      });
      await repos().generations.record({
        eventId: event.id,
        styleName: input.styleName,
        seedHash: hashSeed(seed),
      });
      await repos().analytics.record({
        eventId: event.id,
        eventType: 'avatar_generate',
        visitorId: input.visitorId,
      });
      return new NextResponse(svg, {
        headers: {
          'Content-Type': 'image/svg+xml; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      });
    }

    const png = await composePng({
      theme: event.theme,
      styleName: input.styleName,
      seed,
      size: input.size,
      options: input.options,
    });
    await repos().generations.record({
      eventId: event.id,
      styleName: input.styleName,
      seedHash: hashSeed(seed),
    });
    await repos().analytics.record({
      eventId: event.id,
      eventType: 'avatar_generate',
      visitorId: input.visitorId,
    });

    return new NextResponse(new Uint8Array(png), {
      headers: {
        'Content-Type': 'image/png',
        'Content-Length': String(png.length),
        'Cache-Control': 'no-store',
        'X-Seed-Id': hashSeed(seed).slice(0, 12),
      },
    });
  } catch (err) {
    return handleError(err);
  }
}
