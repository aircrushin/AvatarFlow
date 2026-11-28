import type { Metadata, Viewport } from 'next';
import { I18nProvider } from '@/components/I18nProvider';
import { createTranslator, LOCALE_TAGS } from '@/lib/i18n';
import { getServerLocale } from '@/lib/i18n/server';
import { getSiteSeo, SITE_NAME, absoluteUrl } from '@/lib/seo';
import './globals.css';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  const seo = getSiteSeo(locale);
  return {
    metadataBase: new URL(absoluteUrl('/')),
    title: {
      default: seo.title,
      template: '%s · AvatarFlow',
    },
    description: seo.description,
    keywords: seo.keywords,
    applicationName: SITE_NAME,
    authors: [{ name: SITE_NAME }],
    category: 'business',
    alternates: {
      canonical: '/',
    },
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      locale: seo.ogLocale,
      url: absoluteUrl('/'),
      title: seo.title,
      description: seo.description,
    },
    twitter: {
      card: 'summary_large_image',
      title: seo.title,
      description: seo.description,
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#f7f8f5',
};

/** Organization + WebSite structured data, shared by every public page. */
function structuredDataFor(locale: Awaited<ReturnType<typeof getServerLocale>>) {
  const t = createTranslator(locale);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${absoluteUrl('/')}#organization`,
        name: SITE_NAME,
        url: absoluteUrl('/'),
        description: t('public.seo.description'),
      },
      {
        '@type': 'WebSite',
        '@id': `${absoluteUrl('/')}#website`,
        url: absoluteUrl('/'),
        name: SITE_NAME,
        inLanguage: LOCALE_TAGS[locale],
        publisher: { '@id': `${absoluteUrl('/')}#organization` },
      },
    ],
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getServerLocale();
  const structuredData = structuredDataFor(locale);

  return (
    <html lang={LOCALE_TAGS[locale]}>
      <body>
        <I18nProvider locale={locale}>
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
          />
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}
