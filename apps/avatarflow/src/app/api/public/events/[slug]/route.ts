import { NextResponse } from 'next/server';
import { apiError, handleError } from '@/lib/api';
import { repos } from '@/lib/db';
import { effectiveStatus } from '@/lib/events';
import type { PublicEvent } from '@/lib/types';
import { getServerTranslator } from '@/lib/i18n/server';

export const runtime = 'nodejs';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const t = await getServerTranslator();
    const { slug } = await params;
    const event = await repos().events.getBySlug(slug);
    if (!event) return apiError(t('api.event.notFound'), 404);

    const status = effectiveStatus(event);
    if (status === 'draft' || status === 'paused') {
      return apiError(t('api.event.notOpen'), 403);
    }

    const payload: PublicEvent = {
      slug: event.slug,
      name: event.name,
      subtitle: event.subtitle,
      description: event.description,
      status,
      theme: event.theme,
      styles: [...event.styles]
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((s) => ({ styleName: s.styleName, styleOptions: s.styleOptions })),
    };
    return NextResponse.json(payload);
  } catch (err) {
    return handleError(err);
  }
}
