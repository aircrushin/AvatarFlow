import { NextResponse } from 'next/server';
import { apiError, handleError } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { extractBrandColors } from '@/lib/brand-color';
import { config } from '@/lib/config';
import { repos } from '@/lib/db';
import { storage } from '@/lib/storage';
import { randomUUID } from 'node:crypto';
import { getServerTranslator } from '@/lib/i18n/server';
import { LOGO_MIME_EXT, sanitizeLogoSvg, validateLogoBytes } from '@/lib/media/logo-validation';

export const runtime = 'nodejs';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const t = await getServerTranslator();
    await requireAdmin();
    const { id } = await params;
    const event = await repos().events.getById(id);
    if (!event) return apiError(t('api.event.notFound'), 404);

    const form = await req.formData();
    const file = form.get('file');
    if (!(file instanceof File)) return apiError(t('api.upload.fileRequired'), 400);
    if (file.size > config.limits.logoMaxBytes) return apiError(t('api.upload.fileTooLarge'), 413);

    const mime = file.type;
    const ext = LOGO_MIME_EXT[mime];
    if (!ext) return apiError(t('api.upload.unsupportedType'), 415);

    let bytes: Buffer<ArrayBufferLike> = Buffer.from(await file.arrayBuffer());
    if (!validateLogoBytes(bytes, mime)) return apiError(t('api.upload.contentMismatch'), 415);
    if (mime === 'image/svg+xml') bytes = sanitizeLogoSvg(bytes);

    // Extract brand colors from the uploaded bytes while they are in hand;
    // the storage adapters are write-only by design outside this flow.
    const colors = await extractBrandColors(bytes);

    const key = `logos/${event.id}/${randomUUID()}.${ext}`;
    const stored = await storage().put({ key, body: bytes, contentType: mime });

    const theme = { ...event.theme, logoUrl: stored.url };
    if (colors) {
      theme.primaryColor = colors.primaryColor;
      theme.secondaryColor = colors.secondaryColor;
    }

    const updated = await repos().events.update(id, { theme });
    if (!updated) return apiError(t('api.event.notFound'), 404);
    return NextResponse.json({ url: stored.url, colors });
  } catch (err) {
    return handleError(err);
  }
}
