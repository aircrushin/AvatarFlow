'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import LocaleSwitcher from '@/components/LocaleSwitcher';
import { useI18n } from '@/components/I18nProvider';
import type { MessageKey, Translator } from '@/lib/i18n';
import { getVisitorId } from '@/lib/client';
import {
  cleanAvatarOptions,
  newSeedClient,
  readSvgResponse,
  type AvatarOptions,
} from './client-utils';
import type { PublicEvent, StyleControl } from '@/lib/types';

export default function CreatePage({ params }: { params: Promise<{ slug: string }> }) {
  const router = useRouter();
  const { t } = useI18n();
  const [slug, setSlug] = useState('');
  const [event, setEvent] = useState<PublicEvent | null>(null);
  const [error, setError] = useState('');
  const [styleName, setStyleName] = useState('');
  const [seed, setSeed] = useState('');
  const [preview, setPreview] = useState('');
  const [loading, setLoading] = useState(false);
  const [options, setOptions] = useState<AvatarOptions>({});
  const [appliedOptions, setAppliedOptions] = useState<AvatarOptions>({});
  const [controls, setControls] = useState<StyleControl[]>([]);

  // Auto-preview must run at most once per event+style. Without this guard a
  // failed generation (e.g. a 429) leaves preview empty and re-triggers the
  // effect forever, which hammers the generate endpoint and pins it at 429.
  const autoPreviewKey = useRef('');
  const previewUrlRef = useRef('');

  useEffect(() => {
    let active = true;
    params.then(async ({ slug: s }) => {
      setSlug(s);
      try {
        const res = await fetch(`/api/public/events/${s}`);
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data.error ?? t('common.error.unavailable'));
          return;
        }
        if (data.status === 'expired') {
          setError(t('public.create.expired'));
          return;
        }
        setEvent(data);
        if (data.styles[0]) setStyleName(data.styles[0].styleName);
      } catch {
        if (active) setError(t('common.error.network'));
      }
    });
    return () => {
      active = false;
    };
  }, [params, t]);

  const generate = useCallback(
    async (targetSeed?: string) => {
      if (!styleName) return;
      const useSeed = targetSeed ?? newSeedClient();
      setLoading(true);
      setError('');
      const cleanedOptions = cleanAvatarOptions(options);
      try {
        const res = await fetch(`/api/public/events/${slug}/generate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            styleName,
            seed: useSeed,
            options: cleanedOptions,
            format: 'svg',
            size: 512,
            visitorId: readVisitorId(),
          }),
        });
        const svgText = await readSvgResponse(res, t('api.error.generateFailed'));
        // Persist the raw SVG text so the result page can rebuild a stable
        // data URL. blob: URLs do not survive navigation (common in WeChat).
        try {
          sessionStorage.setItem('avatarflow_svg', svgText);
          sessionStorage.setItem('avatarflow_options', JSON.stringify(cleanedOptions));
        } catch {
          // Storage may be full or disabled; the result page falls back.
        }
        const svgBlob = new Blob([svgText], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(svgBlob);
        if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = url;
        setPreview(url);
        setSeed(useSeed);
        setAppliedOptions(cleanedOptions);
      } catch (e) {
        setError(e instanceof Error ? e.message : t('public.create.generate.failed'));
      } finally {
        setLoading(false);
      }
    },
    [slug, styleName, options, t],
  );

  // Auto-generate a preview once when the event and a style are ready.
  // Deliberately does NOT depend on preview/loading: on failure we show the
  // error and let the user retry manually instead of looping forever.
  useEffect(() => {
    if (!event || !styleName) return;
    const key = `${slug}:${styleName}`;
    if (autoPreviewKey.current === key) return;
    autoPreviewKey.current = key;
    void generate();
  }, [event, styleName, slug, generate]);

  useEffect(() => {
    if (!styleName) return;
    let active = true;
    setControls([]);
    fetch(`/api/public/styles/${styleName}`)
      .then((r) => r.json())
      .then((data: { controls?: StyleControl[] }) => {
        if (active) setControls(data.controls ?? []);
      })
      .catch(() => {
        if (active) setControls([]);
      });
    return () => {
      active = false;
    };
  }, [styleName]);

  const handleResult = () => {
    if (!preview) return;
    try {
      sessionStorage.setItem('avatarflow_preview', preview);
      sessionStorage.setItem('avatarflow_seed', seed);
      sessionStorage.setItem('avatarflow_style', styleName);
      sessionStorage.setItem('avatarflow_options', JSON.stringify(appliedOptions));
    } catch {
      // Ignore storage quota errors.
    }
    router.push(`/e/${slug}/result`);
  };

  if (error && !event) {
    return (
      <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24 }}>
        <div className="card" style={{ padding: 32, maxWidth: 400, textAlign: 'center' }}>
          <p style={{ fontSize: 18, fontWeight: 600 }}>{t('public.create.unavailable')}</p>
          <p className="muted" style={{ fontSize: 14 }}>{error}</p>
        </div>
      </main>
    );
  }

  return (
    <main style={{ minHeight: '100vh', background: event?.theme.backgroundColor ?? 'var(--paper)', paddingBottom: 40 }}>
      <div style={{ maxWidth: 480, margin: '0 auto', padding: '20px 20px 0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 24 }}>
          <button className="btn btn-ghost" style={{ minHeight: 36, padding: '0 12px' }} onClick={() => router.push(`/e/${slug}`)}>
            ← {t('common.back')}
          </button>
          <span className="eyebrow" style={{ color: event?.theme.primaryColor, marginRight: 'auto', marginLeft: 12 }}>{t('public.create.eyebrow')}</span>
          <LocaleSwitcher />
        </div>

        <div className="card" style={{ padding: 16, marginBottom: 16, aspectRatio: '1 / 1', display: 'grid', placeItems: 'center', overflow: 'hidden' }}>
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt={t('public.create.previewAlt')} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          ) : (
            <span className="muted">{t('public.create.preview.loading')}</span>
          )}
        </div>

        {error && (
          <div className="error-msg" style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ flex: 1 }}>{error}</span>
            <button
              className="btn btn-ghost"
              disabled={loading}
              onClick={() => generate(seed || undefined)}
              style={{ minHeight: 34, padding: '0 12px', fontSize: 13, flexShrink: 0 }}
            >
              {t('common.retry')}
            </button>
          </div>
        )}

        <div className="card" style={{ padding: 16, marginBottom: 16 }}>
          <p className="eyebrow" style={{ marginBottom: 12 }}>{t('public.create.style.eyebrow')}</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {event?.styles.map((s) => (
              <button
                key={s.styleName}
                onClick={() => {
                  if (styleName === s.styleName) return;
                  setStyleName(s.styleName);
                  setOptions({});
                  setAppliedOptions({});
                  setPreview('');
                }}
                className="btn btn-ghost"
                style={{
                  minHeight: 38,
                  fontSize: 13,
                  borderColor: styleName === s.styleName ? event.theme.primaryColor : 'var(--line)',
                  background: styleName === s.styleName ? event.theme.primaryColor : 'transparent',
                  color: styleName === s.styleName ? '#fff' : 'var(--ink)',
                }}
              >
                {s.styleName.replace(/-/g, ' ')}
              </button>
            ))}
          </div>
        </div>

        {controls.length > 0 && (
          <div className="card" style={{ padding: 16, marginBottom: 16 }}>
            <p className="eyebrow" style={{ marginBottom: 12 }}>{t('public.create.tune.eyebrow')}</p>
            <div style={{ display: 'grid', gap: 12 }}>
              {controls.map((control) => {
                const current = options[control.key] ?? control.defaultValue;
                if (control.kind === 'range') {
                  return (
                    <label key={control.key} className="field">
                      <span style={{ display: 'flex', justifyContent: 'space-between' }}>
                        {control.label}
                        <span className="mono faint">{Number(current).toFixed(control.step && control.step < 1 ? 1 : 0)}</span>
                      </span>
                      <input
                        type="range"
                        min={control.min}
                        max={control.max}
                        step={control.step}
                        value={Number(current)}
                        onChange={(e) =>
                          setOptions((prev) => ({ ...prev, [control.key]: Number(e.target.value) }))
                        }
                      />
                    </label>
                  );
                }
                return (
                  <label key={control.key} className="field">
                    {control.label}
                    <select
                      value={String(current)}
                      onChange={(e) =>
                        setOptions((prev) => ({ ...prev, [control.key]: e.target.value }))
                      }
                    >
                      {control.defaultValue === '' && <option value="">{t('common.default')}</option>}
                      {control.values?.map((value) => (
                        <option key={value} value={value}>{labelFor(control.key, value, t)}</option>
                      ))}
                    </select>
                  </label>
                );
              })}
            </div>
            <button className="btn btn-ghost" style={{ width: '100%', marginTop: 14 }} disabled={loading} onClick={() => generate(seed || undefined)}>
              {t('public.create.apply')}
            </button>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <button className="btn btn-ghost" disabled={loading} onClick={() => generate()}>
            {loading ? t('public.create.generating') : t('public.create.regenerate')}
          </button>
          <button className="btn btn-accent" disabled={loading || !preview} onClick={handleResult} style={{ background: event?.theme.primaryColor, color: '#fff' }}>
            {t('public.create.next')}
          </button>
        </div>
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

const FLIP_VALUES = ['none', 'horizontal', 'vertical', 'both'] as const;

function labelFor(key: string, value: string, t: Translator): string {
  if (key === 'flip' && (FLIP_VALUES as readonly string[]).includes(value)) {
    return t(`public.create.flip.${value}` as MessageKey);
  }
  return value.replace(/-/g, ' ');
}
