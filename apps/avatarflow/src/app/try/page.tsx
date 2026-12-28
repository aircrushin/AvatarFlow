import type { Metadata } from 'next';
import Link from 'next/link';
import LocaleSwitcher from '@/components/LocaleSwitcher';
import { listStyles } from '@/lib/dicebear/engine';
import { createTranslator } from '@/lib/i18n';
import { getServerLocale } from '@/lib/i18n/server';
import { localizedHref } from '@/lib/i18n/urls';
import { alternatesFor, CONTACT_URL, getSiteSeo, jsonLd, localizedUrl, SITE_NAME } from '@/lib/seo';
import SandboxStudio from './SandboxStudio';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  const t = createTranslator(locale);
  const title = t('public.seo.tryTitle');
  const description = t('public.seo.tryDescription');
  return {
    title,
    description,
    alternates: alternatesFor(locale, '/try'),
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      url: localizedUrl(locale, '/try'),
      title: `${title} · ${SITE_NAME}`,
      description,
      locale: getSiteSeo(locale).ogLocale,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} · ${SITE_NAME}`,
      description,
    },
  };
}

export default async function TryStudioPage() {
  const locale = await getServerLocale();
  const t = createTranslator(locale);
  const styles = listStyles().map(({ name, label }) => ({ name, label }));

  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: SITE_NAME, item: localizedUrl(locale, '/') },
      { '@type': 'ListItem', position: 2, name: t('public.seo.tryTitle'), item: localizedUrl(locale, '/try') },
    ],
  };

  return (
    <main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumb) }} />
      <header style={{ borderBottom: '1px solid var(--line)', background: 'var(--surface)' }}>
        <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 68, gap: 16 }}>
          <Link href={localizedHref(locale, '/')} style={{ fontWeight: 600, letterSpacing: '-0.02em' }}>
            AvatarFlow<span style={{ color: 'var(--ink-faint)' }}>.</span>
          </Link>
          <nav aria-label="Primary" style={{ display: 'flex', alignItems: 'center', gap: 18, fontSize: 14, color: 'var(--ink-soft)' }}>
            <Link href={localizedHref(locale, '/showcase')}>{t('public.home.nav.demos')}</Link>
            <Link href="/admin">{t('public.home.nav.admin')}</Link>
            <LocaleSwitcher style={{ marginLeft: 4 }} />
          </nav>
        </div>
      </header>

      <div className="container" style={{ padding: '44px 0 80px' }}>
        <p className="eyebrow">{t('public.try.eyebrow')}</p>
        <h1 style={{ fontSize: 'clamp(28px, 4vw, 44px)', lineHeight: 1.12, letterSpacing: '-0.03em', margin: '14px 0 12px', maxWidth: 780 }}>
          {t('public.try.title')}
        </h1>
        <p className="muted" style={{ maxWidth: 660, fontSize: 15, lineHeight: 1.7, margin: '0 0 32px' }}>
          {t('public.try.subtitle')}
        </p>

        <SandboxStudio styles={styles} contactUrl={CONTACT_URL} />
      </div>
    </main>
  );
}
