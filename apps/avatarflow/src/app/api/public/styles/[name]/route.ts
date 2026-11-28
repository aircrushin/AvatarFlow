import { NextResponse } from 'next/server';
import { apiError, handleError } from '@/lib/api';
import { isStyleAllowed, styleControls } from '@/lib/dicebear/engine';
import { getServerLocale, getServerTranslator } from '@/lib/i18n/server';

export const runtime = 'nodejs';

/** Tunable options for one whitelisted style. Unknown styles are rejected. */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  try {
    const [t, locale, { name }] = await Promise.all([
      getServerTranslator(),
      getServerLocale(),
      params,
    ]);
    if (!isStyleAllowed(name)) return apiError(t('common.error.styleNotAllowed'), 404);
    return NextResponse.json({ controls: styleControls(name, locale) });
  } catch (err) {
    return handleError(err);
  }
}
