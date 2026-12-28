import type { Metadata } from 'next';
import Link from 'next/link';
import LocaleSwitcher from '@/components/LocaleSwitcher';
import { composeSvg } from '@/lib/dicebear/compose';
import { createTranslator, type Locale, type MessageKey } from '@/lib/i18n';
import { getServerLocale } from '@/lib/i18n/server';
import { localizedHref } from '@/lib/i18n/urls';
import { absoluteUrl, alternatesFor, CONTACT_URL, getSiteSeo, GITHUB_URL, jsonLd, localizedUrl, SITE_NAME } from '@/lib/seo';
import { DEFAULT_THEME } from '@/lib/types';

export const runtime = 'nodejs';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  const seo = getSiteSeo(locale);
  return {
    title: { absolute: seo.title },
    description: seo.description,
    keywords: seo.keywords,
    alternates: alternatesFor(locale, '/'),
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      url: localizedUrl(locale, '/'),
      title: seo.title,
      description: seo.description,
      locale: seo.ogLocale,
    },
    twitter: {
      card: 'summary_large_image',
      title: seo.title,
      description: seo.description,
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

const HERO_SAMPLES = [
  {
    styleName: 'notionists',
    seed: 'ph-launch-maker',
    label: 'Notionists',
    primaryColor: '#16181D',
    avatarBackground: '#F4F7EA',
    stickerText: 'LAUNCH DAY',
  },
  {
    styleName: 'pixel-art',
    seed: 'devconf-2026-dev',
    label: 'Pixel Art',
    primaryColor: '#1E3A8A',
    avatarBackground: '#EFF6FF',
    stickerText: 'DEVCONF 26',
  },
  {
    styleName: 'open-peeps',
    seed: 'acme-offsite-26',
    label: 'Open Peeps',
    primaryColor: '#C2410C',
    avatarBackground: '#FFF7ED',
    stickerText: 'ACME TEAM',
  },
  {
    styleName: 'lorelei',
    seed: 'brand-summit-2026',
    label: 'Lorelei',
    primaryColor: '#0F766E',
    avatarBackground: '#F0FDFA',
    stickerText: 'SUMMIT 2026',
  },
  {
    styleName: 'cats',
    seed: 'oss-community-cat',
    label: 'Cats',
    primaryColor: '#6D28D9',
    avatarBackground: '#F5F3FF',
    stickerText: 'OPEN SOURCE',
  },
] as const;

function offerForLocale(locale: Locale): { price: string; priceCurrency: string } {
  if (locale === 'zh') return { price: '699', priceCurrency: 'CNY' };
  if (locale === 'ja') return { price: '15000', priceCurrency: 'JPY' };
  return { price: '99', priceCurrency: 'USD' };
}

function toSvgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export default async function HomePage() {
  const locale = await getServerLocale();
  const t = createTranslator(locale);
  const seo = getSiteSeo(locale);
  const offer = offerForLocale(locale);
  const isExternalContact = /^https?:\/\//i.test(CONTACT_URL);

  const heroCards = HERO_SAMPLES.map((sample) => {
    const svg = composeSvg({
      styleName: sample.styleName,
      seed: sample.seed,
      size: 256,
      theme: {
        ...DEFAULT_THEME,
        primaryColor: sample.primaryColor,
        avatarBackground: sample.avatarBackground,
        borderEnabled: true,
        borderColor: sample.primaryColor,
        borderWidth: 12,
        stickerEnabled: true,
        stickerText: sample.stickerText,
      },
    });
    return { ...sample, src: toSvgDataUrl(svg) };
  });

  const faqItems = [1, 2, 3, 4].map((n) => ({
    question: t(`public.home.faq.q${n}` as MessageKey),
    answer: t(`public.home.faq.a${n}` as MessageKey),
  }));

  const softwareStructuredData = {
    '@type': 'SoftwareApplication',
    '@id': `${absoluteUrl('/')}#software`,
    name: SITE_NAME,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    url: localizedUrl(locale, '/'),
    description: seo.description,
    inLanguage: locale === 'zh' ? 'zh-CN' : locale,
    logo: absoluteUrl('/icon.svg'),
    image: absoluteUrl('/opengraph-image'),
    featureList: capabilities.map((c) => t(c.title)),
    offers: {
      '@type': 'Offer',
      price: offer.price,
      priceCurrency: offer.priceCurrency,
      availability: 'https://schema.org/InStock',
      url: localizedUrl(locale, '/'),
      description: t('public.home.offer.desc'),
    },
    publisher: { '@id': `${absoluteUrl('/')}#organization` },
  };

  const faqStructuredData = {
    '@type': 'FAQPage',
    mainEntity: faqItems.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  };

  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd({
            '@context': 'https://schema.org',
            '@graph': [softwareStructuredData, faqStructuredData],
          }),
        }}
      />
      <header style={{ borderBottom: '1px solid var(--line)' }}>
        <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 68, gap: 16 }}>
          <Link href={localizedHref(locale, '/')} style={{ fontWeight: 600, letterSpacing: '-0.02em' }}>
            AvatarFlow<span style={{ color: 'var(--ink-faint)' }}>.</span>
          </Link>
          <nav aria-label="Primary" style={{ display: 'flex', alignItems: 'center', gap: 20, fontSize: 14, color: 'var(--ink-soft)' }}>
            <Link href={localizedHref(locale, '/try')} style={{ color: 'var(--ink)', fontWeight: 500 }}>{t('public.home.nav.try')}</Link>
            <Link href={localizedHref(locale, '/showcase')}>{t('public.home.nav.demos')}</Link>
            <Link href="/admin">{t('public.home.nav.admin')}</Link>
            <LocaleSwitcher style={{ marginLeft: 4 }} />
          </nav>
        </div>
      </header>

      <section className="container" style={{ padding: '80px 0 76px' }}>
        <p className="eyebrow">{t('public.home.eyebrow')}</p>
        <h1 style={{ fontSize: 'clamp(36px, 6vw, 68px)', lineHeight: 1.06, letterSpacing: '-0.035em', fontWeight: 600, maxWidth: 900, margin: '20px 0 24px' }}>
          {t('public.home.hero.line1')}
          <br />
          {t('public.home.hero.line2')}
        </h1>
        <p style={{ fontSize: 18, lineHeight: 1.7, color: 'var(--ink-soft)', maxWidth: 640, margin: '0 0 32px' }}>
          {t('public.home.hero.desc')}
        </p>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Link href={localizedHref(locale, '/try')} className="btn btn-accent">{t('public.home.cta.try')}</Link>
          <Link href={localizedHref(locale, '/showcase')} className="btn btn-ghost">{t('public.home.cta.demos')}</Link>
        </div>
        <p className="faint" style={{ fontSize: 12.5, marginTop: 18 }}>
          {t('public.home.hero.trust')}
        </p>

        <div className="hero-strip">
          {heroCards.map((card) => (
            <Link key={card.styleName} href={localizedHref(locale, '/try')} className="hero-sample-card">
              <img
                src={card.src}
                alt={`${card.label} — ${card.stickerText}`}
                width={256}
                height={256}
                loading="eager"
                decoding="async"
                style={{ width: '100%', aspectRatio: '1 / 1', display: 'block', borderRadius: 8 }}
              />
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--ink-soft)', paddingInline: 2 }}>
                <span>{card.label}</span>
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: card.primaryColor, display: 'inline-block' }} />
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="capabilities-heading" style={{ background: 'var(--surface)', borderBlock: '1px solid var(--line)' }}>
        <div className="container" style={{ padding: '72px 0' }}>
          <p className="eyebrow">{t('public.home.capabilities.eyebrow')}</p>
          <h2 id="capabilities-heading" style={{ fontSize: 'clamp(24px, 3vw, 32px)', letterSpacing: '-0.02em', margin: '14px 0 0', maxWidth: 620 }}>
            {t('public.home.capabilities.heading')}
          </h2>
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
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, marginTop: 24 }}>
          <p className="muted" style={{ fontSize: 13, margin: 0, maxWidth: 620, lineHeight: 1.6 }}>
            {t('public.home.pricing.note')}
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link href={localizedHref(locale, '/try')} className="btn btn-accent">{t('public.home.cta.try')}</Link>
            <a
              href={CONTACT_URL}
              target={isExternalContact ? '_blank' : undefined}
              rel={isExternalContact ? 'noopener noreferrer' : undefined}
              className="btn btn-ghost"
            >
              {t('public.home.cta.contact')}
            </a>
          </div>
        </div>
      </section>

      <section aria-labelledby="faq-heading" style={{ background: 'var(--surface)', borderBlock: '1px solid var(--line)' }}>
        <div className="container" style={{ padding: '72px 0' }}>
          <p className="eyebrow">{t('public.home.faq.eyebrow')}</p>
          <h2 id="faq-heading" style={{ fontSize: 'clamp(24px, 3vw, 32px)', letterSpacing: '-0.02em', margin: '14px 0 0' }}>
            {t('public.home.faq.title')}
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16, marginTop: 32 }}>
            {faqItems.map((item) => (
              <div key={item.question} className="card" style={{ padding: 24 }}>
                <h3 style={{ fontSize: 16, fontWeight: 600, margin: '0 0 10px' }}>{item.question}</h3>
                <p className="muted" style={{ fontSize: 14, lineHeight: 1.7, margin: 0 }}>{item.answer}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer style={{ borderTop: '1px solid var(--line)', padding: '28px 0', color: 'var(--ink-faint)', fontSize: 13 }}>
        <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div>© {new Date().getFullYear()} AvatarFlow · {t('public.home.footer')}</div>
          <div style={{ display: 'flex', gap: 18 }}>
            <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--ink-soft)' }}>
              {t('public.home.footer.github')}
            </a>
            <a
              href={CONTACT_URL}
              target={isExternalContact ? '_blank' : undefined}
              rel={isExternalContact ? 'noopener noreferrer' : undefined}
              style={{ color: 'var(--ink-soft)' }}
            >
              {t('public.home.footer.contact')}
            </a>
          </div>
        </div>
      </footer>
    </main>
  );
}
