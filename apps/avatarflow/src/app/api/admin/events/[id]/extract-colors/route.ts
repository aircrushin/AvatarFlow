import { NextResponse } from 'next/server';
import { apiError, handleError } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { extractBrandColors } from '@/lib/brand-color';
import { repos } from '@/lib/db';
import { storage } from '@/lib/storage';
import { getServerTranslator } from '@/lib/i18n/server';

export const runtime = 'nodejs';

type Ctx = { params: Promise<{ id: string }> };

/** Re-extract brand colors from a previously uploaded logo. Does not persist. */
export async function POST(_req: Request, { params }: Ctx) {
  try {
    const t = await getServerTranslator();
    await requireAdmin();
    const { id } = await params;
    const event = await repos().events.getById(id);
    if (!event) return apiError(t('api.event.notFound'), 404);

    const logoUrl = event.theme.logoUrl;
    if (!logoUrl) return apiError(t('api.logo.notUploaded'), 400);

    const bytes = await storage().get(logoUrl);
    if (!bytes) return apiError(t('api.logo.fileMissing'), 404);

    const colors = await extractBrandColors(bytes);
    if (!colors) return apiError(t('api.logo.colorsNotFound'), 422);

    return NextResponse.json(colors);
  } catch (err) {
    return handleError(err);
  }
}
