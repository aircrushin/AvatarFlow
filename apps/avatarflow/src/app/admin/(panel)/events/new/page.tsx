'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/components/I18nProvider';
import { slugFromName } from '@/lib/slug';
import { DEFAULT_THEME, type EventStatus, type EventTheme } from '@/lib/types';
import {
  ColorField,
  PhonePreview,
  StatusPicker,
  StylePicker,
  type StyleOption,
} from '@/components/admin/EventFormParts';

export default function NewEventPage() {
  const router = useRouter();
  const { t } = useI18n();
  const [styles, setStyles] = useState<StyleOption[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [form, setForm] = useState({
    slug: '',
    name: '',
    subtitle: '',
    description: '',
    status: 'draft' as EventStatus,
  });
  const [theme, setTheme] = useState<EventTheme>(DEFAULT_THEME);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  // Once the organizer edits the slug by hand, stop overwriting it from the name.
  const slugLocked = useRef(false);

  useEffect(() => {
    fetch('/api/public/styles')
      .then((r) => r.json())
      .then((d) => {
        setStyles(d.styles);
        setSelected(d.styles.slice(0, 3).map((s: StyleOption) => s.name));
      })
      .catch(() => setError(t('admin.form.loadStylesFailed')));
  }, []);

  const setThemeField = <K extends keyof EventTheme>(key: K, value: EventTheme[K]) =>
    setTheme((prev) => ({ ...prev, [key]: value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/admin/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          theme,
          styles: selected.map((name, i) => ({ styleName: name, styleOptions: {}, sortOrder: i })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? t('admin.form.createFailed'));
      router.push(`/admin/events/${data.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('admin.form.createFailed'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="adm-page">
      <div className="adm-crumbs">
        <Link href="/admin/events">{t('admin.nav.events')}</Link>
        <span aria-hidden>/</span>
        <span style={{ color: 'var(--a-ink-2)' }}>{t('admin.tab.new')}</span>
      </div>
      <header className="adm-head adm-rise">
        <div>
          <h1 className="adm-title">{t('admin.action.newEvent')}</h1>
          <p className="adm-sub">{t('admin.form.newSubtitle')}</p>
        </div>
      </header>

      <form onSubmit={submit} className="adm-split adm-rise adm-rise-1">
        <div>
          <section className="adm-card adm-section">
            <div className="adm-card-head">
              <div>
                <h2 className="adm-card-title"><StepNo n={1} />{t('admin.form.basics')}</h2>
              </div>
            </div>
            <div className="adm-card-body adm-form-grid">
              <div className="adm-field">
                <label htmlFor="new-name">{t('admin.form.name')}</label>
                <input
                  id="new-name"
                  required
                  autoFocus
                  maxLength={120}
                  value={form.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      name,
                      slug: slugLocked.current ? prev.slug : slugFromName(name),
                    }));
                  }}
                  placeholder={t('admin.form.namePlaceholder')}
                />
              </div>
              <div className="adm-field">
                <div className="adm-label-row">
                  <label htmlFor="new-slug">{t('admin.form.slug')}</label>
                  <span className="adm-hint">{t('admin.form.slugHint')}</span>
                </div>
                <div className="adm-prefix">
                  <span>/e/</span>
                  <input
                    id="new-slug"
                    required
                    className="adm-mono"
                    value={form.slug}
                    onChange={(e) => {
                      const slug = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-');
                      slugLocked.current = slug.length > 0;
                      setForm((prev) => ({ ...prev, slug }));
                    }}
                    placeholder="spring-brand-2026"
                  />
                </div>
              </div>
              <div className="adm-field">
                <label htmlFor="new-sub">{t('admin.form.subtitle')}</label>
                <input id="new-sub" maxLength={200} value={form.subtitle} placeholder={t('admin.form.subtitlePlaceholder')} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} />
              </div>
              <div className="adm-field">
                <div className="adm-label-row">
                  <label htmlFor="new-desc">{t('admin.form.description')}</label>
                  <span className="adm-hint">{t('admin.form.descriptionHint')}</span>
                </div>
                <textarea id="new-desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="adm-field">
                <span className="adm-label">{t('admin.form.status')}</span>
                <StatusPicker value={form.status} options={['draft', 'active', 'paused']} onChange={(status) => setForm({ ...form, status })} />
              </div>
            </div>
          </section>

          <section className="adm-card adm-section">
            <div className="adm-card-head">
              <div>
                <h2 className="adm-card-title"><StepNo n={2} />{t('admin.form.styles')}</h2>
                <p className="adm-card-desc">{t('admin.form.stylesDesc')}</p>
              </div>
              <span className="adm-mono adm-faint">{selected.length} / {styles.length || '—'}</span>
            </div>
            <div className="adm-card-body">
              <StylePicker styles={styles} selected={selected} onChange={setSelected} />
            </div>
          </section>

          <section className="adm-card adm-section">
            <div className="adm-card-head">
              <div>
                <h2 className="adm-card-title"><StepNo n={3} />{t('admin.form.theme')}</h2>
                <p className="adm-card-desc">{t('admin.form.themeDescNew')}</p>
              </div>
            </div>
            <div className="adm-card-body adm-form-grid">
              <div className="adm-form-row">
                <ColorField label={t('admin.form.primaryColor')} value={theme.primaryColor} onChange={(v) => setThemeField('primaryColor', v)} />
                <ColorField label={t('admin.form.secondaryColor')} value={theme.secondaryColor} onChange={(v) => setThemeField('secondaryColor', v)} />
                <ColorField label={t('admin.form.backgroundColor')} value={theme.backgroundColor} onChange={(v) => setThemeField('backgroundColor', v)} />
                <ColorField label={t('admin.form.avatarBackground')} value={theme.avatarBackground} onChange={(v) => setThemeField('avatarBackground', v)} />
              </div>
              <div className="adm-field">
                <label htmlFor="new-ins">{t('admin.form.instructions')}</label>
                <textarea id="new-ins" maxLength={1000} value={theme.instructions} onChange={(e) => setThemeField('instructions', e.target.value)} />
              </div>
            </div>
          </section>

          <div className="adm-savebar" data-state={error ? 'error' : 'dirty'}>
            <div className="adm-savebar-status">
              <i />
              {error || (selected.length === 0 ? t('admin.form.noStyles') : t('admin.form.createWithStatus', { status: t(`common.status.${form.status}`) }))}
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <Link href="/admin/events" className="adm-btn adm-btn-sm" style={{ background: 'transparent', borderColor: '#3a3d43', color: '#c4c8bf' }}>{t('common.cancel')}</Link>
              <button className="adm-btn adm-btn-lime adm-btn-sm" type="submit" disabled={saving || selected.length === 0 || !form.name || !form.slug}>
                {saving ? t('admin.action.creating') : t('admin.action.createEvent')}
              </button>
            </div>
          </div>
        </div>

        <aside className="adm-sticky">
          <PhonePreview name={form.name} subtitle={form.subtitle} description={form.description} theme={theme} styleName={selected[0]} />
        </aside>
      </form>
    </main>
  );
}

function StepNo({ n }: { n: number }) {
  return (
    <span
      className="adm-mono"
      style={{ display: 'inline-grid', placeItems: 'center', width: 20, height: 20, marginRight: 10, borderRadius: 6, background: 'var(--a-ink)', color: 'var(--a-lime)', fontSize: 11, verticalAlign: '1px' }}
    >
      {n}
    </span>
  );
}
