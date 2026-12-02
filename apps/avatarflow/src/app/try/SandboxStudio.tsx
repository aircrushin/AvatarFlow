'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useI18n } from '@/components/I18nProvider';
import { newSeedClient, readSvgResponse } from '@/app/e/[slug]/create/client-utils';
import { svgToDataUrl } from '@/lib/wechat';

interface StyleItem {
  name: string;
  label: string;
}

interface BrandPreset {
  id: string;
  label: string;
  eventName: string;
  styleName: string;
  primaryColor: string;
  secondaryColor: string;
  avatarBackground: string;
  borderColor: string;
  borderWidth: number;
  stickerText: string;
  logoDataUrl: string;
}

function makeBadgeLogo(bg: string, fg: string, glyph: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><rect width="120" height="120" rx="28" fill="${bg}"/><text x="60" y="66" font-family="system-ui,sans-serif" font-size="52" font-weight="800" fill="${fg}" text-anchor="middle" dominant-baseline="central">${glyph}</text></svg>`;
  return svgToDataUrl(svg);
}

const PRESETS: BrandPreset[] = [
  {
    id: 'launch',
    label: 'Launch Day',
    eventName: 'Product Hunt Launch Day',
    styleName: 'notionists',
    primaryColor: '#16181D',
    secondaryColor: '#C8F056',
    avatarBackground: '#F4F7EA',
    borderColor: '#16181D',
    borderWidth: 10,
    stickerText: 'LAUNCH DAY 2026',
    logoDataUrl: makeBadgeLogo('#16181D', '#C8F056', 'P'),
  },
  {
    id: 'devconf',
    label: 'DevConf Global',
    eventName: 'DevConf Global 2026',
    styleName: 'pixel-art',
    primaryColor: '#1E3A8A',
    secondaryColor: '#38BDF8',
    avatarBackground: '#EFF6FF',
    borderColor: '#1E3A8A',
    borderWidth: 10,
    stickerText: 'DEVCONF 2026',
    logoDataUrl: makeBadgeLogo('#1E3A8A', '#38BDF8', '</>'),
  },
  {
    id: 'acme',
    label: 'Acme Offsite',
    eventName: 'Acme Brand Offsite',
    styleName: 'open-peeps',
    primaryColor: '#C2410C',
    secondaryColor: '#FDBA74',
    avatarBackground: '#FFF7ED',
    borderColor: '#C2410C',
    borderWidth: 10,
    stickerText: 'ACME TEAM',
    logoDataUrl: makeBadgeLogo('#C2410C', '#FFF7ED', 'A'),
  },
];

const INITIAL = PRESETS[0]!;

export default function SandboxStudio({
  styles,
  contactUrl,
}: {
  styles: StyleItem[];
  contactUrl: string;
}) {
  const { t } = useI18n();

  const [presetId, setPresetId] = useState<string>(INITIAL.id);
  const [eventName, setEventName] = useState(INITIAL.eventName);
  const [logoPreviewUrl, setLogoPreviewUrl] = useState<string | null>(INITIAL.logoDataUrl);
  const [styleName, setStyleName] = useState(INITIAL.styleName);
  const [seed, setSeed] = useState('avatarflow-launch-2026');
  const [primaryColor, setPrimaryColor] = useState(INITIAL.primaryColor);
  const [secondaryColor, setSecondaryColor] = useState(INITIAL.secondaryColor);
  const [avatarBackground, setAvatarBackground] = useState(INITIAL.avatarBackground);
  const [borderEnabled, setBorderEnabled] = useState(true);
  const [borderColor, setBorderColor] = useState(INITIAL.borderColor);
  const [borderWidth, setBorderWidth] = useState(INITIAL.borderWidth);
  const [stickerEnabled, setStickerEnabled] = useState(true);
  const [stickerText, setStickerText] = useState(INITIAL.stickerText);

  const [activeTab, setActiveTab] = useState<'avatar' | 'microsite'>('avatar');
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [rendering, setRendering] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [statusNote, setStatusNote] = useState('');
  const [error, setError] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const uploadedObjectUrl = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (uploadedObjectUrl.current) URL.revokeObjectURL(uploadedObjectUrl.current);
    };
  }, []);

  const buildPayload = useCallback(
    (format: 'svg' | 'png', size: number) => ({
      styleName,
      seed,
      format,
      size,
      theme: {
        primaryColor,
        secondaryColor,
        avatarBackground,
        borderEnabled,
        borderColor,
        borderWidth,
        stickerEnabled,
        stickerText,
      },
    }),
    [
      styleName,
      seed,
      primaryColor,
      secondaryColor,
      avatarBackground,
      borderEnabled,
      borderColor,
      borderWidth,
      stickerEnabled,
      stickerText,
    ],
  );

  useEffect(() => {
    const timer = window.setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setRendering(true);
      setError('');
      try {
        const res = await fetch('/api/public/sandbox/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(buildPayload('svg', 512)),
          signal: controller.signal,
        });
        const svgText = await readSvgResponse(res, t('public.create.generate.failed'));
        if (controller.signal.aborted) return;
        setPreviewUrl(svgToDataUrl(svgText));
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        setError(err instanceof Error ? err.message : t('public.create.generate.failed'));
      } finally {
        if (!controller.signal.aborted) setRendering(false);
      }
    }, 160);

    return () => window.clearTimeout(timer);
  }, [buildPayload, t]);

  const applyPreset = (preset: BrandPreset) => {
    if (uploadedObjectUrl.current) {
      URL.revokeObjectURL(uploadedObjectUrl.current);
      uploadedObjectUrl.current = null;
    }
    setPresetId(preset.id);
    setEventName(preset.eventName);
    setLogoPreviewUrl(preset.logoDataUrl);
    setStyleName(preset.styleName);
    setPrimaryColor(preset.primaryColor);
    setSecondaryColor(preset.secondaryColor);
    setAvatarBackground(preset.avatarBackground);
    setBorderEnabled(true);
    setBorderColor(preset.borderColor);
    setBorderWidth(preset.borderWidth);
    setStickerEnabled(true);
    setStickerText(preset.stickerText);
    setStatusNote('');
    setError('');
  };

  const handleLogoUpload = async (file: File | undefined) => {
    if (!file) return;
    setExtracting(true);
    setStatusNote('');
    setError('');

    if (uploadedObjectUrl.current) URL.revokeObjectURL(uploadedObjectUrl.current);
    const localUrl = URL.createObjectURL(file);
    uploadedObjectUrl.current = localUrl;
    setLogoPreviewUrl(localUrl);
    setPresetId('custom');

    try {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch('/api/public/sandbox/extract-colors', {
        method: 'POST',
        body: form,
      });
      const data = (await res.json().catch(() => ({}))) as {
        colors?: { primaryColor: string; secondaryColor: string } | null;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || t('common.error.imageProcess'));
      }
      if (data.colors) {
        setPrimaryColor(data.colors.primaryColor);
        setSecondaryColor(data.colors.secondaryColor);
        setBorderColor(data.colors.primaryColor);
        setStatusNote(t('public.try.upload.extracted'));
      } else {
        setStatusNote(t('public.try.upload.noColor'));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.error.imageProcess'));
    } finally {
      setExtracting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDownloadPng = async () => {
    setDownloading(true);
    setError('');
    try {
      const res = await fetch('/api/public/sandbox/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildPayload('png', 1024)),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || t('public.result.downloadFailed'));
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `avatarflow-${styleName}-${seed.slice(0, 8)}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('public.result.downloadFailed'));
    } finally {
      setDownloading(false);
    }
  };

  const isExternalContact = /^https?:\/\//i.test(contactUrl);

  return (
    <div>
      <div className="studio-grid">
        {/* Left: Controls */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Presets */}
          <section className="card" style={{ padding: 20 }}>
            <div className="eyebrow" style={{ marginBottom: 12 }}>{t('public.try.presets.label')}</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {PRESETS.map((preset) => {
                const active = presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={active ? 'btn' : 'btn btn-ghost'}
                    style={{ minHeight: 36, padding: '0 14px', fontSize: 13 }}
                  >
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: '50%',
                        background: preset.primaryColor,
                        border: `2px solid ${preset.secondaryColor}`,
                        display: 'inline-block',
                      }}
                    />
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Logo upload + event title */}
          <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <div className="eyebrow" style={{ marginBottom: 10 }}>{t('public.try.upload.label')}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                {logoPreviewUrl && (
                  <img
                    src={logoPreviewUrl}
                    alt={t('public.event.logoAlt')}
                    style={{
                      width: 48,
                      height: 48,
                      objectFit: 'contain',
                      borderRadius: 10,
                      border: '1px solid var(--line)',
                      background: '#fff',
                      padding: 4,
                    }}
                  />
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  style={{ display: 'none' }}
                  onChange={(e) => void handleLogoUpload(e.target.files?.[0])}
                />
                <button
                  type="button"
                  className="btn btn-accent"
                  style={{ minHeight: 38, padding: '0 16px', fontSize: 13 }}
                  disabled={extracting}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {extracting ? t('public.try.upload.extracting') : t('public.try.upload.button')}
                </button>
                {logoPreviewUrl && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ minHeight: 38, padding: '0 12px', fontSize: 12 }}
                    onClick={() => {
                      if (uploadedObjectUrl.current) {
                        URL.revokeObjectURL(uploadedObjectUrl.current);
                        uploadedObjectUrl.current = null;
                      }
                      setLogoPreviewUrl(null);
                    }}
                  >
                    {t('public.try.upload.clear')}
                  </button>
                )}
              </div>
              <p className="faint" style={{ fontSize: 12, margin: '8px 0 0' }}>
                {statusNote || t('public.try.upload.hint')}
              </p>
            </div>

            <div className="field">
              <label htmlFor="sandbox-event-name">{t('public.try.eventName.label')}</label>
              <input
                id="sandbox-event-name"
                type="text"
                maxLength={80}
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
              />
            </div>
          </section>

          {/* Brand colors + sticker + border */}
          <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div>
              <div className="eyebrow" style={{ marginBottom: 12 }}>{t('public.try.colors.label')}</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 12 }}>
                {[
                  { label: t('public.try.colors.primary'), value: primaryColor, set: setPrimaryColor },
                  { label: t('public.try.colors.secondary'), value: secondaryColor, set: setSecondaryColor },
                  { label: t('public.try.colors.avatarBg'), value: avatarBackground, set: setAvatarBackground },
                  { label: t('public.try.colors.border'), value: borderColor, set: setBorderColor },
                ].map((item) => (
                  <label
                    key={item.label}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                      fontSize: 12,
                      color: 'var(--ink-soft)',
                      cursor: 'pointer',
                    }}
                  >
                    <span>{item.label}</span>
                    <span
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '6px 8px',
                        border: '1px solid var(--line)',
                        borderRadius: 8,
                        background: '#fff',
                      }}
                    >
                      <input
                        type="color"
                        value={item.value}
                        onChange={(e) => item.set(e.target.value.toUpperCase())}
                        style={{ width: 24, height: 24, border: 0, padding: 0, background: 'transparent', cursor: 'pointer' }}
                      />
                      <span className="mono" style={{ fontSize: 12, color: 'var(--ink)' }}>{item.value}</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
              <div className="field">
                <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span>{t('public.try.sticker.label')}</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={stickerEnabled}
                      onChange={(e) => setStickerEnabled(e.target.checked)}
                      style={{ width: 'auto', minHeight: 0 }}
                    />
                    <span>{t('public.try.sticker.toggle')}</span>
                  </span>
                </label>
                <input
                  type="text"
                  maxLength={40}
                  disabled={!stickerEnabled}
                  placeholder={t('public.try.sticker.placeholder')}
                  value={stickerText}
                  onChange={(e) => setStickerText(e.target.value)}
                />
              </div>

              <div className="field">
                <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span>{t('public.try.border.label')} ({borderWidth}px)</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={borderEnabled}
                      onChange={(e) => setBorderEnabled(e.target.checked)}
                      style={{ width: 'auto', minHeight: 0 }}
                    />
                    <span>{t('public.try.border.toggle')}</span>
                  </span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={28}
                  step={2}
                  disabled={!borderEnabled}
                  value={borderWidth}
                  onChange={(e) => setBorderWidth(Number(e.target.value))}
                  style={{ padding: 0, border: 0, background: 'transparent' }}
                />
              </div>
            </div>
          </section>

          {/* 20 CC0 styles */}
          <section className="card" style={{ padding: 20 }}>
            <div className="eyebrow" style={{ marginBottom: 12 }}>{t('public.try.styles.label')}</div>
            <div className="studio-style-grid">
              {styles.map((s) => {
                const selected = s.name === styleName;
                return (
                  <button
                    key={s.name}
                    type="button"
                    onClick={() => setStyleName(s.name)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 6,
                      padding: 8,
                      borderRadius: 10,
                      border: selected ? '2px solid var(--ink)' : '1px solid var(--line)',
                      background: selected ? 'var(--paper)' : '#fff',
                      cursor: 'pointer',
                    }}
                  >
                    <img
                      src={`/api/public/styles/${s.name}/preview`}
                      alt={s.label}
                      width={52}
                      height={52}
                      loading="lazy"
                      style={{ width: 52, height: 52, borderRadius: 8, background: '#f5f5f5' }}
                    />
                    <span style={{ fontSize: 11, color: 'var(--ink-soft)', textAlign: 'center', lineHeight: 1.2 }}>
                      {s.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right: Sticky Live Preview */}
        <div className="studio-preview-col">
          <div className="card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
              <button
                type="button"
                onClick={() => setActiveTab('avatar')}
                className={activeTab === 'avatar' ? 'btn' : 'btn btn-ghost'}
                style={{ flex: 1, minHeight: 36, fontSize: 13 }}
              >
                {t('public.try.tab.avatar')}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('microsite')}
                className={activeTab === 'microsite' ? 'btn' : 'btn btn-ghost'}
                style={{ flex: 1, minHeight: 36, fontSize: 13 }}
              >
                {t('public.try.tab.microsite')}
              </button>
            </div>

            {activeTab === 'avatar' ? (
              <div
                style={{
                  aspectRatio: '1 / 1',
                  width: '100%',
                  borderRadius: 12,
                  overflow: 'hidden',
                  background: avatarBackground,
                  border: '1px solid var(--line)',
                  display: 'grid',
                  placeItems: 'center',
                  position: 'relative',
                }}
              >
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt={t('public.create.previewAlt')}
                    style={{ width: '100%', height: '100%', objectFit: 'contain', opacity: rendering ? 0.65 : 1, transition: 'opacity 0.15s ease' }}
                  />
                ) : (
                  <span className="muted" style={{ fontSize: 13 }}>{t('public.try.preview.loading')}</span>
                )}
              </div>
            ) : (
              <div
                style={{
                  borderRadius: 24,
                  border: '6px solid #16181d',
                  background: '#F6F7F4',
                  padding: 20,
                  minHeight: 380,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 16,
                }}
              >
                <div style={{ textAlign: 'center' }}>
                  {logoPreviewUrl && (
                    <img
                      src={logoPreviewUrl}
                      alt={t('public.event.logoAlt')}
                      style={{ width: 48, height: 48, objectFit: 'contain', margin: '0 auto 12px', display: 'block', borderRadius: 10 }}
                    />
                  )}
                  <span
                    style={{
                      display: 'inline-block',
                      fontSize: 10,
                      fontWeight: 600,
                      letterSpacing: '0.1em',
                      textTransform: 'uppercase',
                      padding: '4px 10px',
                      borderRadius: 999,
                      background: secondaryColor,
                      color: '#16181d',
                    }}
                  >
                    {t('public.try.microsite.badge')}
                  </span>
                  <h3 style={{ fontSize: 20, margin: '12px 0 8px', color: '#16181d' }}>
                    {eventName || 'AvatarFlow'}
                  </h3>
                </div>

                {previewUrl && (
                  <div style={{ width: 168, height: 168, margin: '0 auto', borderRadius: 12, overflow: 'hidden', boxShadow: '0 8px 24px rgb(0 0 0 / 10%)' }}>
                    <img src={previewUrl} alt={t('public.create.previewAlt')} style={{ width: '100%', height: '100%', display: 'block' }} />
                  </div>
                )}

                <div
                  style={{
                    borderRadius: 10,
                    padding: '12px 16px',
                    textAlign: 'center',
                    fontSize: 14,
                    fontWeight: 600,
                    background: primaryColor,
                    color: '#fff',
                  }}
                >
                  {t('public.try.microsite.cta')}
                </div>
              </div>
            )}

            {error && (
              <p className="error-msg" style={{ marginTop: 12, marginBottom: 0 }}>{error}</p>
            )}

            <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ flex: 1 }}
                onClick={() => setSeed(newSeedClient())}
              >
                {t('public.try.shuffle')}
              </button>
              <button
                type="button"
                className="btn btn-accent"
                style={{ flex: 1 }}
                disabled={downloading}
                onClick={() => void handleDownloadPng()}
              >
                {downloading ? t('public.try.downloading') : t('public.try.download')}
              </button>
            </div>
          </div>

          {/* Conversion CTA card */}
          <div className="card" style={{ padding: 18, marginTop: 14, background: 'var(--surface)' }}>
            <p style={{ fontSize: 13.5, lineHeight: 1.6, margin: '0 0 12px', color: 'var(--ink)' }}>
              {t('public.try.cta.banner')}
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Link href="/showcase" className="btn btn-ghost" style={{ minHeight: 36, fontSize: 13 }}>
                {t('public.try.cta.demos')}
              </Link>
              <a
                href={contactUrl}
                target={isExternalContact ? '_blank' : undefined}
                rel={isExternalContact ? 'noopener noreferrer' : undefined}
                className="btn"
                style={{ minHeight: 36, fontSize: 13 }}
              >
                {t('public.try.cta.contact')}
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
