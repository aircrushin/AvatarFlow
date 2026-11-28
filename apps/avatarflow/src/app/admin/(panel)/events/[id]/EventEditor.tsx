'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/components/I18nProvider';
import { LOCALE_TAGS } from '@/lib/i18n';
import type { EventFull, EventStatus, EventTheme } from '@/lib/types';
import {
  ColorField,
  PhonePreview,
  StatusPicker,
  StylePicker,
  Switch,
  type StyleOption,
} from '@/components/admin/EventFormParts';
import { IconSparkle } from '@/components/admin/icons';

type SaveState = 'clean' | 'dirty' | 'saving' | 'error';

export function EventEditor({ event, styles }: { event: EventFull; styles: StyleOption[] }) {
  const router = useRouter();
  const { t, locale } = useI18n();
  const initial = useMemo(
    () => ({
      form: {
        name: event.name,
        subtitle: event.subtitle,
        description: event.description,
        status: event.status,
        generationLimit: event.generationLimit ?? 0,
      },
      theme: event.theme,
      selected: [...event.styles].sort((a, b) => a.sortOrder - b.sortOrder).map((s) => s.styleName),
    }),
    [event],
  );

  const [form, setForm] = useState(initial.form);
  const [theme, setTheme] = useState<EventTheme>(initial.theme);
  const [selected, setSelected] = useState<string[]>(initial.selected);
  const [baseline, setBaseline] = useState(() => JSON.stringify(initial));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [extracted, setExtracted] = useState<{ primaryColor: string; secondaryColor: string } | null>(null);

  const dirty = JSON.stringify({ form, theme, selected }) !== baseline;
  const state: SaveState = saving ? 'saving' : error ? 'error' : dirty ? 'dirty' : 'clean';

  const save = useCallback(async () => {
    if (selected.length === 0) {
      setError(t('admin.form.noStyles'));
      return;
    }
    setSaving(true);
    setError('');
    try {
      const existing = new Map(event.styles.map((s) => [s.styleName, s.styleOptions]));
      // Logo is owned by the assets tab; sending a stale value would clobber a fresh upload.
      const { logoUrl: _logoUrl, ...themePatch } = theme;
      const res = await fetch(`/api/admin/events/${event.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          generationLimit: form.generationLimit > 0 ? form.generationLimit : null,
          theme: themePatch,
          styles: selected.map((name, i) => ({ styleName: name, styleOptions: existing.get(name) ?? {}, sortOrder: i })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? t('admin.editor.saveFailed'));
      setBaseline(JSON.stringify({ form, theme, selected }));
      setSavedAt(new Date());
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('admin.editor.saveFailed'));
    } finally {
      setSaving(false);
    }
  }, [event.id, event.styles, form, theme, selected, router, t]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (dirty && !saving) void save();
      }
    };
    const onLeave = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('beforeunload', onLeave);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('beforeunload', onLeave);
    };
  }, [dirty, saving, save]);

  const reset = () => {
    const snap = JSON.parse(baseline) as typeof initial;
    setForm(snap.form);
    setTheme(snap.theme);
    setSelected(snap.selected);
    setError('');
  };

  const setThemeField = <K extends keyof EventTheme>(key: K, value: EventTheme[K]) => {
    setError('');
    setTheme((prev) => ({ ...prev, [key]: value }));
  };
  const setFormField = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setError('');
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const extractColors = async () => {
    setExtracting(true);
    setError('');
    setExtracted(null);
    try {
      const res = await fetch(`/api/admin/events/${event.id}/extract-colors`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? t('admin.editor.extractFailed'));
      setTheme((prev) => ({ ...prev, primaryColor: data.primaryColor, secondaryColor: data.secondaryColor }));
      setExtracted({ primaryColor: data.primaryColor, secondaryColor: data.secondaryColor });
    } catch (err) {
      setError(err instanceof Error ? err.message : t('admin.editor.extractFailed'));
    } finally {
      setExtracting(false);
    }
  };

  return (
    <div className="adm-split">
      <div>
        <section className="adm-card adm-section">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">{t('admin.form.basics')}</h2>
              <p className="adm-card-desc">{t('admin.form.basicsDesc')}</p>
            </div>
          </div>
          <div className="adm-card-body adm-form-grid">
            <div className="adm-field">
              <label htmlFor="ev-name">{t('admin.form.name')}</label>
              <input id="ev-name" value={form.name} maxLength={120} onChange={(e) => setFormField('name', e.target.value)} />
            </div>
            <div className="adm-field">
              <label htmlFor="ev-sub">{t('admin.form.subtitle')}</label>
              <input id="ev-sub" value={form.subtitle} maxLength={200} placeholder={t('admin.form.subtitlePlaceholder')} onChange={(e) => setFormField('subtitle', e.target.value)} />
            </div>
            <div className="adm-field">
              <div className="adm-label-row">
                <label htmlFor="ev-desc">{t('admin.form.description')}</label>
                <span className="adm-hint">{t('admin.form.descriptionHint')}</span>
              </div>
              <textarea id="ev-desc" value={form.description} onChange={(e) => setFormField('description', e.target.value)} />
            </div>
            <div className="adm-field">
              <span className="adm-label">{t('admin.form.eventStatus')}</span>
              <StatusPicker value={form.status} options={['draft', 'active', 'paused', 'expired']} onChange={(v: EventStatus) => setFormField('status', v)} />
            </div>
            <div className="adm-field" style={{ maxWidth: 280 }}>
              <label htmlFor="ev-limit">{t('admin.form.generationLimit')}</label>
              <input id="ev-limit" type="number" min={0} value={form.generationLimit} onChange={(e) => setFormField('generationLimit', Math.max(0, Number(e.target.value) || 0))} />
              <span className="adm-hint">{t('admin.form.generationLimitHint')}</span>
            </div>
          </div>
        </section>

        <section className="adm-card adm-section">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">{t('admin.form.styles')}</h2>
              <p className="adm-card-desc">{t('admin.form.stylesDesc')}</p>
            </div>
            <span className="adm-mono adm-faint">{selected.length} / {styles.length}</span>
          </div>
          <div className="adm-card-body">
            <StylePicker styles={styles} selected={selected} onChange={(v) => { setError(''); setSelected(v); }} />
          </div>
        </section>

        <section className="adm-card adm-section">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">{t('admin.form.theme')}</h2>
              <p className="adm-card-desc">{t('admin.form.themeDescEdit')}</p>
            </div>
            <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => void extractColors()} disabled={extracting || !theme.logoUrl} title={theme.logoUrl ? undefined : t('admin.editor.extractTitle')}>
              <IconSparkle />
              {extracting ? t('admin.editor.extracting') : t('admin.editor.extractColors')}
            </button>
          </div>
          <div className="adm-card-body adm-form-grid">
            <div className="adm-form-row">
              <ColorField label={t('admin.form.primaryColor')} value={theme.primaryColor} onChange={(v) => setThemeField('primaryColor', v)} />
              <ColorField label={t('admin.form.secondaryColor')} value={theme.secondaryColor} onChange={(v) => setThemeField('secondaryColor', v)} />
              <ColorField label={t('admin.form.backgroundColor')} value={theme.backgroundColor} onChange={(v) => setThemeField('backgroundColor', v)} />
              <ColorField label={t('admin.form.avatarBackground')} value={theme.avatarBackground} onChange={(v) => setThemeField('avatarBackground', v)} />
            </div>
            {extracted && (
              <p className="adm-hint" style={{ margin: '-4px 0 0' }}>
                {t('admin.editor.extractedHint', { primary: extracted.primaryColor, secondary: extracted.secondaryColor })}
              </p>
            )}

            <div className="adm-toggle-row">
              <div>
                <div className="adm-label">{t('admin.editor.border')}</div>
                <div className="adm-hint">{t('admin.editor.borderHint')}</div>
              </div>
              <Switch label={t('admin.editor.border')} checked={theme.borderEnabled} onChange={(v) => setThemeField('borderEnabled', v)} />
            </div>
            {theme.borderEnabled && (
              <div className="adm-form-row">
                <ColorField label={t('admin.editor.borderColor')} value={theme.borderColor} onChange={(v) => setThemeField('borderColor', v)} />
                <div className="adm-field">
                  <div className="adm-label-row">
                    <label htmlFor="ev-bw">{t('admin.editor.borderWidth')}</label>
                    <span className="adm-mono adm-faint">{theme.borderWidth}px</span>
                  </div>
                  <input id="ev-bw" type="range" min={0} max={40} value={theme.borderWidth} onChange={(e) => setThemeField('borderWidth', Number(e.target.value))} style={{ height: 38, padding: 0, border: 0, boxShadow: 'none', accentColor: '#14161a' }} />
                </div>
              </div>
            )}

            <div className="adm-toggle-row">
              <div>
                <div className="adm-label">{t('admin.editor.sticker')}</div>
                <div className="adm-hint">{t('admin.editor.stickerHint')}</div>
              </div>
              <Switch label={t('admin.editor.sticker')} checked={theme.stickerEnabled} onChange={(v) => setThemeField('stickerEnabled', v)} />
            </div>
            {theme.stickerEnabled && (
              <div className="adm-field">
                <div className="adm-label-row">
                  <label htmlFor="ev-sticker">{t('admin.editor.stickerText')}</label>
                  <span className="adm-mono adm-faint">{theme.stickerText.length}/40</span>
                </div>
                <input id="ev-sticker" value={theme.stickerText} maxLength={40} placeholder={t('admin.editor.stickerPlaceholder')} onChange={(e) => setThemeField('stickerText', e.target.value)} />
              </div>
            )}

            <div className="adm-field">
              <label htmlFor="ev-ins">{t('admin.form.instructions')}</label>
              <textarea id="ev-ins" value={theme.instructions} maxLength={1000} onChange={(e) => setThemeField('instructions', e.target.value)} />
            </div>
            <div className="adm-field">
              <label htmlFor="ev-contact">{t('admin.form.contact')}</label>
              <input id="ev-contact" value={theme.contact} maxLength={500} placeholder={t('admin.form.contactPlaceholder')} onChange={(e) => setThemeField('contact', e.target.value)} />
            </div>
          </div>
        </section>

        <div className="adm-savebar" data-state={state === 'saving' ? 'dirty' : state} role="status">
          <div className="adm-savebar-status">
            <i />
            {state === 'clean' && (savedAt ? t('admin.editor.savedAt', { time: savedAt.toLocaleTimeString(LOCALE_TAGS[locale], { hour: '2-digit', minute: '2-digit' }) }) : t('admin.editor.savedAll'))}
            {state === 'dirty' && t('common.unsaved')}
            {state === 'saving' && t('common.saving')}
            {state === 'error' && error}
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {dirty && (
              <button type="button" className="adm-btn adm-btn-sm" style={{ background: 'transparent', borderColor: '#3a3d43', color: '#c4c8bf' }} onClick={reset} disabled={saving}>
                {t('admin.action.undo')}
              </button>
            )}
            <button type="button" className="adm-btn adm-btn-lime adm-btn-sm" onClick={save} disabled={!dirty || saving} title="Ctrl / ⌘ + S">
              {saving ? t('common.saving') : t('admin.action.saveChanges')}
            </button>
          </div>
        </div>
      </div>

      <aside className="adm-sticky">
        <PhonePreview name={form.name} subtitle={form.subtitle} description={form.description} theme={theme} styleName={selected[0]} />
      </aside>
    </div>
  );
}
