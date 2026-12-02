import { NextResponse } from 'next/server';
import { createTranslator } from '@/lib/i18n';
import { getServerLocale } from '@/lib/i18n/server';

export function apiError(message: string, status = 400): NextResponse {
  return NextResponse.json({ error: message }, { status });
}

export function apiOk<T>(data: T): NextResponse {
  return NextResponse.json(data, { status: 200 });
}

/** Normalizes thrown errors from repos/auth into localized API responses. */
export async function handleError(err: unknown): Promise<NextResponse> {
  const t = createTranslator(await getServerLocale());
  const e = err as Error & { status?: number };
  if (e?.status === 401) return apiError(t('common.error.unauthorized'), 401);
  if (e?.message === 'SLUG_CONFLICT') return apiError(t('common.error.slugConflict'), 409);
  if (e?.message === 'STYLE_NOT_ALLOWED') return apiError(t('common.error.styleNotAllowed'), 400);
  console.error('[api]', err);
  return apiError(t('common.error.internal'), 500);
}

export function clientIp(req: Request): string {
  const cfIp = req.headers.get('cf-connecting-ip')?.trim();
  if (cfIp) return cfIp;
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0]!.trim();
  return req.headers.get('x-real-ip') ?? 'unknown';
}
