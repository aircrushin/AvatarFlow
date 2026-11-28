'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import LocaleSwitcher from '@/components/LocaleSwitcher';
import { useI18n } from '@/components/I18nProvider';
import { track } from '@/lib/client';
import { isDefaultInstructions, type PublicEvent } from '@/lib/types';

export default function EventIntroClient({ slug }: { slug: string }) {
  const { t } = useI18n();
  const [event, setEvent] = useState<PublicEvent | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(`/api/public/events/${slug}`);
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data.error ?? t('common.error.unavailable'));
          return;
        }
        setEvent(data);
        void track(slug, 'page_view');
      } catch {
        if (active) setError(t('common.error.network'));
      }
    })();
    return () => {
      active = false;
    };
  }, [slug, t]);

  if (error) {
    return (
      <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, background: 'var(--paper)' }}>
        <div className="card" style={{ padding: 32, maxWidth: 400, textAlign: 'center' }}>
          <p style={{ fontSize: 18, fontWeight: 600, marginBottom: 8 }}>{t('public.event.unavailable')}</p>
          <p className="muted" style={{ fontSize: 14 }}>{error}</p>
        </div>
      </main>
    );
  }

  if (!event) {
    return (
      <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
        <p className="muted">{t('common.loading')}</p>
      </main>
    );
  }

  const theme = event.theme;
  const instructions = event.description
    ? event.description
    : isDefaultInstructions(theme.instructions)
      ? t('public.event.defaultInstructions')
      : theme.instructions;

  return (
    <main style={{ minHeight: '100vh', background: theme.backgroundColor }}>
      <div style={{ maxWidth: 480, margin: '0 auto', minHeight: '100vh', display: 'flex', flexDirection: 'column', padding: '28px 22px 32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 44 }}>
          {theme.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={theme.logoUrl} alt={t('public.event.logoAlt')} style={{ height: 32, maxWidth: 120, objectFit: 'contain' }} />
          ) : (
            <span style={{ fontWeight: 600, letterSpacing: '-0.02em' }}>AvatarFlow</span>
          )}
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: theme.secondaryColor }} />
          <LocaleSwitcher style={{ marginLeft: 'auto' }} />
        </div>

        <div style={{ flex: 1 }}>
          <p className="eyebrow" style={{ color: theme.primaryColor }}>{t('public.event.eyebrow')}</p>
          <h1 style={{ fontSize: 36, lineHeight: 1.2, letterSpacing: '-0.03em', margin: '14px 0 12px' }}>
            {event.name}
          </h1>
          {event.subtitle && (
            <p style={{ fontSize: 17, color: theme.primaryColor, opacity: 0.8, marginBottom: 20 }}>{event.subtitle}</p>
          )}
          <p style={{ fontSize: 15, lineHeight: 1.8, color: 'var(--ink-soft)', whiteSpace: 'pre-wrap' }}>
            {instructions}
          </p>
        </div>

        <div style={{ marginTop: 40 }}>
          <Link
            href={`/e/${slug}/create`}
            className="btn btn-accent"
            style={{ width: '100%', minHeight: 52, fontSize: 16, background: theme.primaryColor, color: '#fff', borderColor: theme.primaryColor }}
          >
            {t('public.event.start')}
          </Link>
          {event.status === 'expired' && (
            <p className="muted" style={{ fontSize: 13, textAlign: 'center', marginTop: 14 }}>
              {t('public.event.expired')}
            </p>
          )}
          {theme.contact && (
            <p className="faint" style={{ fontSize: 12, textAlign: 'center', marginTop: 20 }}>{theme.contact}</p>
          )}
        </div>
      </div>
    </main>
  );
}
