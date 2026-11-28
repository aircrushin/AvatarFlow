import { NextResponse } from 'next/server';
import { apiError, handleError } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { repos } from '@/lib/db';
import { isStyleAllowed } from '@/lib/dicebear/engine';
import { updateEventSchema } from '@/lib/validation';
import type { EventFull } from '@/lib/types';
import { getServerTranslator } from '@/lib/i18n/server';

export const runtime = 'nodejs';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  try {
    const t = await getServerTranslator();
    await requireAdmin();
    const { id } = await params;
    const event = await repos().events.getById(id);
    if (!event) return apiError(t('api.event.notFound'), 404);
    return NextResponse.json(event);
  } catch (err) {
    return handleError(err);
  }
}

export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const t = await getServerTranslator();
    await requireAdmin();
    const { id } = await params;
    const body = await req.json();
    const parsed = updateEventSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(t('api.invalidParams'), 400);
    }
    const patch = parsed.data;

    if (patch.styles) {
      for (const s of patch.styles) {
        if (!isStyleAllowed(s.styleName)) {
          return apiError(t('api.style.notInList', { style: s.styleName }), 400);
        }
      }
    }

    const cleaned: Partial<EventFull> = { ...patch } as Partial<EventFull>;
    const updated = await repos().events.update(id, cleaned);
    if (!updated) return apiError(t('api.event.notFound'), 404);
    return NextResponse.json(updated);
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    const t = await getServerTranslator();
    await requireAdmin();
    const { id } = await params;
    const ok = await repos().events.remove(id);
    if (!ok) return apiError(t('api.event.notFound'), 404);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
