import { NextResponse } from 'next/server';
import { apiError, clientIp, handleError } from '@/lib/api';
import { extractBrandColors } from '@/lib/brand-color';
import { config } from '@/lib/config';
import { getServerTranslator } from '@/lib/i18n/server';
import { LOGO_MIME_EXT, sanitizeLogoSvg, validateLogoBytes } from '@/lib/media/logo-validation';
import { rateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';

/**
 * Public, stateless logo color extractor for the /try interactive studio.
 * Processes the uploaded logo in memory only — nothing is persisted to storage or DB.
 */
export async function POST(req: Request) {
  try {
    const t = await getServerTranslator();
    if (!rateLimit(`sandbox-extract:${clientIp(req)}`, 20, 60_000)) {
      return NextResponse.json(
        { error: t('api.error.rateLimited'), retryAfterSeconds: 60 },
        { status: 429, headers: { 'Retry-After': '60' } },
      );
    }

    const form = await req.formData();
    const file = form.get('file');
    if (!(file instanceof File)) return apiError(t('api.upload.fileRequired'), 400);
    if (file.size > config.limits.logoMaxBytes) return apiError(t('api.upload.fileTooLarge'), 413);

    const mime = file.type;
    if (!LOGO_MIME_EXT[mime]) return apiError(t('api.upload.unsupportedType'), 415);

    let bytes: Buffer<ArrayBufferLike> = Buffer.from(await file.arrayBuffer());
    if (!validateLogoBytes(bytes, mime)) return apiError(t('api.upload.contentMismatch'), 415);
    if (mime === 'image/svg+xml') bytes = sanitizeLogoSvg(bytes);

    const colors = await extractBrandColors(bytes);
    return NextResponse.json({ colors });
  } catch (err) {
    return handleError(err);
  }
}
