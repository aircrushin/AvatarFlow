import type { Metadata, Viewport } from 'next';
import { I18nProvider } from '@/components/I18nProvider';
import { createTranslator, LOCALE_TAGS } from '@/lib/i18n';
import { getServerLocale, isUrlLocaleLocked } from '@/lib/i18n/server';
import { absoluteUrl, CONTACT_EMAIL, getSiteSeo, GITHUB_URL, jsonLd, SITE_NAME } from '@/lib/seo';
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
  // Do not disable zoom: WCAG 1.4.4 and mobile usability best practice.
  themeColor: '#f7f8f5',
  colorScheme: 'light',
};

/** Organization + WebSite structured data, shared by every public page. */
function structuredDataFor(locale: Awaited<ReturnType<typeof getServerLocale>>) {
  const t = createTranslator(locale);
  const origin = absoluteUrl('/');
  const organization: Record<string, unknown> = {
    '@type': 'Organization',
    '@id': `${origin}#organization`,
    name: SITE_NAME,
    url: origin,
    logo: absoluteUrl('/icon.svg'),
    description: t('public.seo.description'),
    sameAs: [GITHUB_URL],
  };
  if (CONTACT_EMAIL) {
    organization.contactPoint = {
      '@type': 'ContactPoint',
      contactType: 'sales',
      email: CONTACT_EMAIL,
    };
  }
  return {
    '@context': 'https://schema.org',
    '@graph': [
      organization,
      {
        '@type': 'WebSite',
        '@id': `${origin}#website`,
        url: origin,
        name: SITE_NAME,
        inLanguage: LOCALE_TAGS[locale],
        publisher: { '@id': `${origin}#organization` },
      },
    ],
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getServerLocale();
  const urlLocked = await isUrlLocaleLocked();
  const structuredData = structuredDataFor(locale);

  return (
    <html lang={LOCALE_TAGS[locale]}>
      <body>
        <I18nProvider locale={locale} urlLocked={urlLocked}>
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }}
          />
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}
