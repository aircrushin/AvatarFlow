import { NextResponse } from 'next/server';
import { z } from 'zod';
import { apiError, clientIp, handleError } from '@/lib/api';
import { requireAdminSecrets } from '@/lib/config';
import { setSessionCookie, verifyPassword } from '@/lib/auth';
import { rateLimit } from '@/lib/rate-limit';
import { getServerTranslator } from '@/lib/i18n/server';

export const runtime = 'nodejs';

const schema = z.object({ password: z.string().min(1).max(256) });

export async function POST(req: Request) {
  try {
    const t = await getServerTranslator();
    if (!rateLimit(`login:${clientIp(req)}`, 10, 60_000)) {
      return apiError(t('api.auth.tooManyAttempts'), 429);
    }
    requireAdminSecrets();
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return apiError(t('api.auth.passwordRequired'), 400);
    if (!verifyPassword(parsed.data.password)) return apiError(t('api.auth.invalidPassword'), 401);
    await setSessionCookie();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
