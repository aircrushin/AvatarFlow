import type { Metadata } from 'next';
import Link from 'next/link';
import LocaleSwitcher from '@/components/LocaleSwitcher';
import { repos } from '@/lib/db';
import { effectiveStatus } from '@/lib/events';
import { createTranslator, type MessageKey } from '@/lib/i18n';
import { getServerLocale } from '@/lib/i18n/server';
import { localizedHref } from '@/lib/i18n/urls';
import { absoluteUrl, alternatesFor, getSiteSeo, isIndexableDemo, jsonLd, localizedUrl, SITE_NAME } from '@/lib/seo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  const t = createTranslator(locale);
  const title = t('public.seo.showcaseTitle');
  return {
    title,
    description: t('public.seo.showcaseDescription'),
    alternates: alternatesFor(locale, '/showcase'),
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      url: localizedUrl(locale, '/showcase'),
      title: `${title} · ${SITE_NAME}`,
      description: t('public.seo.showcaseOgDescription'),
      locale: getSiteSeo(locale).ogLocale,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} · ${SITE_NAME}`,
      description: t('public.seo.showcaseDescription'),
    },
  };
}

export default async function ShowcasePage() {
  const locale = await getServerLocale();
  const t = createTranslator(locale);
  const events = (await repos().events.list()).filter(
    (e) => ['active', 'expired'].includes(effectiveStatus(e)),
  );
  const demoEvents = events.filter((e) => isIndexableDemo(e.slug));

  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: SITE_NAME, item: localizedUrl(locale, '/') },
          { '@type': 'ListItem', position: 2, name: t('public.seo.showcaseTitle'), item: localizedUrl(locale, '/showcase') },
        ],
      },
      ...(demoEvents.length > 0
        ? [{
            '@type': 'ItemList',
            name: t('public.seo.showcaseTitle'),
            itemListElement: demoEvents.map((e, index) => ({
              '@type': 'ListItem',
              position: index + 1,
              name: e.name,
              url: absoluteUrl(`/e/${e.slug}`),
            })),
          }]
        : []),
    ],
  };

  return (
    <main className="container" style={{ padding: '72px 0' }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <Link href={localizedHref(locale, '/')} className="faint" style={{ fontSize: 13 }}>← {t('public.showcase.back')}</Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link href={localizedHref(locale, '/try')} className="btn btn-accent" style={{ minHeight: 34, padding: '0 14px', fontSize: 13 }}>
            {t('public.home.cta.try')}
          </Link>
          <LocaleSwitcher />
        </div>
      </div>
      <p className="eyebrow" style={{ marginTop: 40 }}>{t('public.showcase.eyebrow')}</p>
      <h1 style={{ fontSize: 40, letterSpacing: '-0.03em', margin: '16px 0 12px' }}>{t('public.showcase.title')}</h1>
      <p className="muted" style={{ maxWidth: 560, lineHeight: 1.7, marginBottom: 40 }}>
        {t('public.showcase.intro')}
      </p>

      {events.length === 0 ? (
        <div className="card" style={{ padding: 40, textAlign: 'center' }}>
          <p style={{ fontSize: 16, marginBottom: 8 }}>{t('public.showcase.empty')}</p>
          <p className="muted" style={{ fontSize: 14, marginBottom: 20 }}>
            {t('public.showcase.empty.hint')}
          </p>
          <Link href="/admin/events/new" className="btn">{t('public.showcase.create')}</Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
          {events.map((e) => (
            <Link key={e.id} href={`/e/${e.slug}`} className="card" style={{ padding: 24, display: 'block' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="eyebrow">{t(`common.status.${effectiveStatus(e)}` as MessageKey)}</span>
                <span className="faint mono" style={{ fontSize: 11 }}>/e/{e.slug}</span>
              </div>
              <h2 style={{ fontSize: 20, margin: '18px 0 8px' }}>{e.name}</h2>
              <p className="muted" style={{ fontSize: 14, lineHeight: 1.6, margin: 0 }}>{e.subtitle || e.description.slice(0, 60)}</p>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
