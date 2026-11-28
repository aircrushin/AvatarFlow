import type { Metadata } from 'next';
import Link from 'next/link';
import LocaleSwitcher from '@/components/LocaleSwitcher';
import { createTranslator } from '@/lib/i18n';
import { getServerLocale } from '@/lib/i18n/server';
import { absoluteUrl, getSiteSeo } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  const seo = getSiteSeo(locale);
  return {
    title: { absolute: seo.title },
    description: seo.description,
    keywords: seo.keywords,
    alternates: { canonical: '/' },
    openGraph: {
      type: 'website',
      url: absoluteUrl('/'),
      title: seo.title,
      description: seo.description,
      locale: seo.ogLocale,
    },
  };
}

const capabilities = [
  { n: '01', title: 'public.home.capabilities.brand.title', desc: 'public.home.capabilities.brand.desc' },
  { n: '02', title: 'public.home.capabilities.microsite.title', desc: 'public.home.capabilities.microsite.desc' },
  { n: '03', title: 'public.home.capabilities.interaction.title', desc: 'public.home.capabilities.interaction.desc' },
  { n: '04', title: 'public.home.capabilities.share.title', desc: 'public.home.capabilities.share.desc' },
  { n: '05', title: 'public.home.capabilities.analytics.title', desc: 'public.home.capabilities.analytics.desc' },
] as const;

export default async function HomePage() {
  const locale = await getServerLocale();
  const t = createTranslator(locale);
  const seo = getSiteSeo(locale);

  const softwareStructuredData = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'AvatarFlow',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    url: absoluteUrl('/'),
    description: seo.description,
    offers: {
      '@type': 'Offer',
      price: '699',
      priceCurrency: 'CNY',
      description: t('public.home.offer.desc'),
    },
  };

  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareStructuredData) }}
      />
      <header style={{ borderBottom: '1px solid var(--line)' }}>
        <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 68 }}>
          <Link href="/" style={{ fontWeight: 600, letterSpacing: '-0.02em' }}>
            AvatarFlow<span style={{ color: 'var(--ink-faint)' }}>.</span>
          </Link>
          <nav style={{ display: 'flex', alignItems: 'center', gap: 20, fontSize: 14, color: 'var(--ink-soft)' }}>
            <Link href="/showcase">{t('public.home.nav.demos')}</Link>
            <Link href="/admin">{t('public.home.nav.admin')}</Link>
            <LocaleSwitcher style={{ marginLeft: 4 }} />
          </nav>
        </div>
      </header>

      <section className="container" style={{ padding: '96px 0 88px' }}>
        <p className="eyebrow">{t('public.home.eyebrow')}</p>
        <h1 style={{ fontSize: 'clamp(36px, 6vw, 68px)', lineHeight: 1.06, letterSpacing: '-0.035em', fontWeight: 600, maxWidth: 900, margin: '20px 0 24px' }}>
          {t('public.home.hero.line1')}
          <br />
          {t('public.home.hero.line2')}
        </h1>
        <p style={{ fontSize: 18, lineHeight: 1.7, color: 'var(--ink-soft)', maxWidth: 620, margin: '0 0 36px' }}>
          {t('public.home.hero.desc')}
        </p>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Link href="/showcase" className="btn btn-accent">{t('public.home.cta.demos')}</Link>
          <Link href="/admin" className="btn btn-ghost">{t('public.home.cta.admin')}</Link>
        </div>
      </section>

      <section style={{ background: 'var(--surface)', borderBlock: '1px solid var(--line)' }}>
        <div className="container" style={{ padding: '72px 0' }}>
          <p className="eyebrow">{t('public.home.capabilities.eyebrow')}</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 0, marginTop: 32 }}>
            {capabilities.map((c) => (
              <div key={c.n} style={{ padding: '28px 28px 28px 0', borderTop: '1px solid var(--line)' }}>
                <div className="mono faint" style={{ fontSize: 12, marginBottom: 18 }}>{c.n}</div>
                <h3 style={{ fontSize: 18, fontWeight: 600, margin: '0 0 10px' }}>{t(c.title)}</h3>
                <p style={{ fontSize: 14, lineHeight: 1.7, color: 'var(--ink-soft)', margin: 0 }}>{t(c.desc)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container" style={{ padding: '80px 0' }}>
        <p className="eyebrow">{t('public.home.pricing.eyebrow')}</p>
        <h2 style={{ fontSize: 32, letterSpacing: '-0.02em', margin: '16px 0 40px' }}>{t('public.home.pricing.title')}</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
          <div className="card" style={{ padding: 24 }}>
            <div className="faint" style={{ fontSize: 13 }}>{t('public.home.pricing.pilot')}</div>
            <div style={{ fontSize: 28, fontWeight: 600, margin: '10px 0' }}>{t('public.home.pricing.pilot.price')}</div>
            <p className="muted" style={{ fontSize: 13, lineHeight: 1.6 }}>{t('public.home.pricing.pilot.desc')}</p>
          </div>
          <div className="card" style={{ padding: 24, borderColor: 'var(--ink)' }}>
            <div style={{ fontSize: 13 }}>{t('public.home.pricing.standard')}</div>
            <div style={{ fontSize: 28, fontWeight: 600, margin: '10px 0' }}>{t('public.home.pricing.standard.price')}</div>
            <p className="muted" style={{ fontSize: 13, lineHeight: 1.6 }}>{t('public.home.pricing.standard.desc')}</p>
          </div>
          <div className="card" style={{ padding: 24 }}>
            <div className="faint" style={{ fontSize: 13 }}>{t('public.home.pricing.enterprise')}</div>
            <div style={{ fontSize: 28, fontWeight: 600, margin: '10px 0' }}>{t('public.home.pricing.enterprise.price')}</div>
            <p className="muted" style={{ fontSize: 13, lineHeight: 1.6 }}>{t('public.home.pricing.enterprise.desc')}</p>
          </div>
        </div>
        <p className="faint" style={{ fontSize: 12, marginTop: 20 }}>
          {t('public.home.pricing.note')}
        </p>
      </section>

      <footer style={{ borderTop: '1px solid var(--line)', padding: '28px 0', color: 'var(--ink-faint)', fontSize: 13 }}>
        <div className="container">© {new Date().getFullYear()} AvatarFlow · {t('public.home.footer')}</div>
      </footer>
    </main>
  );
}
