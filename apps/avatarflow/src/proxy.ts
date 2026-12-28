import { NextResponse, type NextRequest } from 'next/server';

/**
 * URL-driven locale routing for indexable multilingual SEO.
 *
 * Public marketing pages live at three canonical URL sets:
 *   en (default): /, /try, /showcase
 *   zh:           /zh, /zh/try, /zh/showcase
 *   ja:           /ja, /ja/try, /ja/showcase
 *
 * Localized URLs are rewritten to the underlying App Router pages with a
 * trusted request header so server rendering, metadata, canonicals and
 * hreflang all agree with the URL. Non-marketing pages (/e/*, /admin/*)
 * keep their existing cookie / Accept-Language behaviour.
 */
const LOCALE_HEADER = 'x-avatarflow-locale';
const URL_LOCALE_HEADER = 'x-avatarflow-url-locale';
const MARKETING_PATHS = new Set(['/', '/try', '/showcase']);
const URL_LOCALES = new Set(['zh', 'ja']);

function normalize(pathname: string): string {
  const clean = pathname.replace(/\/+$/, '');
  return clean || '/';
}

export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const segments = pathname.split('/').filter(Boolean);
  const first = segments[0];

  // Always strip client-supplied locale hints to prevent spoofing.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.delete(LOCALE_HEADER);
  requestHeaders.delete(URL_LOCALE_HEADER);

  if (first && URL_LOCALES.has(first)) {
    const internalPath = normalize(`/${segments.slice(1).join('/')}`);
    if (!MARKETING_PATHS.has(internalPath)) {
      return NextResponse.next({ request: { headers: requestHeaders } });
    }
    const rewriteUrl = request.nextUrl.clone();
    rewriteUrl.pathname = internalPath;
    requestHeaders.set(LOCALE_HEADER, first);
    requestHeaders.set(URL_LOCALE_HEADER, '1');
    return NextResponse.rewrite(rewriteUrl, { request: { headers: requestHeaders } });
  }

  if (MARKETING_PATHS.has(normalize(pathname))) {
    requestHeaders.set(LOCALE_HEADER, 'en');
    requestHeaders.set(URL_LOCALE_HEADER, '1');
  }

  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|icon\\.svg|(?:^|/)opengraph-image|robots\\.txt|sitemap\\.xml|manifest\\.webmanifest|llms\\.txt|hero/).*)',
  ],
};
