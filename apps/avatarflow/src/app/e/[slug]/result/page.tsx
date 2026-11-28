'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import LocaleSwitcher from '@/components/LocaleSwitcher';
import { useI18n } from '@/components/I18nProvider';
import { getVisitorId, track } from '@/lib/client';
import { blobToDataUrl, isWechatBrowser, svgToDataUrl } from '@/lib/wechat';
import { parseStoredOptions, type AvatarOptions } from '../create/client-utils';
import type { PublicEvent } from '@/lib/types';

export default function ResultPage({ params }: { params: Promise<{ slug: string }> }) {
  const router = useRouter();
  const { t } = useI18n();
  const [slug, setSlug] = useState('');
  const [event, setEvent] = useState<PublicEvent | null>(null);
  const [preview, setPreview] = useState('');
  const [seed, setSeed] = useState('');
  const [styleName, setStyleName] = useState('');
  const [options, setOptions] = useState<AvatarOptions>({});
  const [downloading, setDownloading] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [inWechat, setInWechat] = useState(false);
  // PNG data URL shown for long-press saving inside WeChat (a.download ignored).
  const [saveImage, setSaveImage] = useState('');

  useEffect(() => {
    let active = true;
    setInWechat(isWechatBrowser());
    params.then(async ({ slug: s }) => {
      setSlug(s);
      // Prefer the raw SVG text saved by the create page: a data URL survives
      // navigation and can be long-pressed in WeChat, unlike a blob: URL.
      const svg = sessionStorage.getItem('avatarflow_svg');
      setPreview(svg ? svgToDataUrl(svg) : (sessionStorage.getItem('avatarflow_preview') ?? ''));
      setSeed(sessionStorage.getItem('avatarflow_seed') ?? '');
      setStyleName(sessionStorage.getItem('avatarflow_style') ?? '');
      setOptions(parseStoredOptions(sessionStorage.getItem('avatarflow_options')));
      try {
        const res = await fetch(`/api/public/events/${s}`);
        const data = await res.json();
        if (active && res.ok) setEvent(data);
      } catch {
        // Preview still works from session storage.
      }
    });
    return () => {
      active = false;
    };
  }, [params]);

  const downloadPng = async () => {
    if (!seed || !styleName) {
      setError(t('public.result.sessionExpired'));
      return;
    }
    setDownloading(true);
    setError('');
    try {
      const res = await fetch(`/api/public/events/${slug}/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          styleName,
          seed,
          options,
          format: 'png',
          size: 1024,
          visitorId: readVisitorId(),
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error((data as { error?: string }).error ?? t('public.result.downloadFailed'));
      }
      const blob = await res.blob();
      if (inWechat) {
        // WeChat's webview ignores the download attribute. Show a real PNG
        // <img> instead so the user can long-press to save to the album.
        const dataUrl = await blobToDataUrl(blob, t('common.error.imageProcess'));
        setSaveImage(dataUrl);
        setNotice(t('public.result.save.hint'));
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `avatarflow-${slug}-${seed.slice(0, 8)}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        setNotice(t('public.result.download.started'));
      }
      void track(slug, 'avatar_download');
    } catch (e) {
      setError(e instanceof Error ? e.message : t('public.result.downloadFailed'));
    } finally {
      setDownloading(false);
    }
  };

  const share = async () => {
    const url = window.location.origin + `/e/${slug}`;
    void track(slug, 'share_click');
    if (inWechat) {
      setNotice(t('public.result.wechat.shareTip'));
      return;
    }
    try {
      if (navigator.share) {
        await navigator.share({ title: event?.name ?? 'AvatarFlow', text: t('public.result.share.text'), url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setNotice(t('public.result.link.copied'));
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      setNotice(`${t('public.result.link.label')}${url}`);
    }
  };

  const primary = event?.theme.primaryColor ?? 'var(--ink)';

  return (
    <main style={{ minHeight: '100vh', background: event?.theme.backgroundColor ?? 'var(--paper)', paddingBottom: 40 }}>
      <div style={{ maxWidth: 480, margin: '0 auto', padding: '20px 20px 0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 24 }}>
          <button className="btn btn-ghost" style={{ minHeight: 36, padding: '0 12px' }} onClick={() => router.push(`/e/${slug}/create`)}>
            ← {t('public.result.regenerate')}
          </button>
          <span className="eyebrow" style={{ color: primary, marginRight: 'auto', marginLeft: 12 }}>{t('public.result.eyebrow')}</span>
          <LocaleSwitcher />
        </div>

        <div className="card" style={{ padding: 16, aspectRatio: '1 / 1', display: 'grid', placeItems: 'center', overflow: 'hidden' }}>
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt={t('public.result.previewAlt')} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          ) : (
            <span className="muted">{t('public.result.noPreview')}</span>
          )}
        </div>

        <p style={{ textAlign: 'center', fontSize: 15, margin: '20px 0 24px', fontWeight: 500 }}>
          {event?.name ?? t('public.result.defaultName')}
        </p>

        {notice && <p className="muted" style={{ fontSize: 13, textAlign: 'center', marginBottom: 12 }}>{notice}</p>}
        {error && <p className="error-msg" style={{ fontSize: 13, textAlign: 'center', marginBottom: 12 }}>{error}</p>}

        {saveImage && (
          <div className="card" style={{ padding: 12, marginTop: 16, textAlign: 'center' }}>
            <p style={{ fontSize: 13, marginBottom: 10, fontWeight: 500 }}>{t('public.result.save.hint')}</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={saveImage} alt={t('public.result.save.alt')} style={{ width: '100%', maxWidth: 320, borderRadius: 8 }} />
          </div>
        )}

        <div style={{ display: 'grid', gap: 10, marginTop: 16 }}>
          <button className="btn btn-accent" disabled={downloading} onClick={downloadPng} style={{ minHeight: 50, background: primary, color: '#fff' }}>
            {downloading ? t('public.result.downloading') : (inWechat ? t('public.result.makeSaveable') : t('public.result.download'))}
          </button>
          <button className="btn btn-ghost" onClick={share} style={{ minHeight: 50 }}>{t('public.result.share')}</button>
        </div>

        <p className="faint" style={{ fontSize: 12, textAlign: 'center', marginTop: 18, lineHeight: 1.6 }}>
          {inWechat
            ? t('public.result.wechat.hint')
            : t('public.result.download.hint')}
        </p>
      </div>
    </main>
  );
}

function readVisitorId(): string | undefined {
  try {
    return getVisitorId();
  } catch {
    return undefined;
  }
}
