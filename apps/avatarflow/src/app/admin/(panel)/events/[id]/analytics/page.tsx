import { notFound } from 'next/navigation';
import { repos } from '@/lib/db';
import { percent } from '@/lib/format';
import { createTranslator } from '@/lib/i18n';
import { getServerLocale } from '@/lib/i18n/server';
import { IconDownload } from '@/components/admin/icons';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const DAYS = 7;

export default async function AnalyticsPage({ params }: { params: Promise<{ id: string }> }) {
  const locale = await getServerLocale();
  const t = createTranslator(locale);
  const { id } = await params;
  const event = await repos().events.getById(id);
  if (!event) notFound();

  const [counts, sparse, generationCount] = await Promise.all([
    repos().analytics.countByType(id),
    repos().analytics.dailySeries(id, DAYS),
    repos().generations.countForEvent(id),
  ]);

  // The repository only returns days that have events (keyed by UTC date).
  const byDay = new Map(sparse.map((d) => [d.day, d.count]));
  const series = Array.from({ length: DAYS }, (_, i) => {
    const day = new Date(Date.now() - (DAYS - 1 - i) * 86_400_000).toISOString().slice(0, 10);
    return { day, count: byDay.get(day) ?? 0 };
  });
  const maxDay = Math.max(1, ...series.map((d) => d.count));
  const weekTotal = series.reduce((a, d) => a + d.count, 0);

  const views = counts.page_view;
  const funnel = [
    { label: t('admin.analytics.pageViews'), value: views },
    { label: t('admin.analytics.funnelGenerate'), value: counts.avatar_generate },
    { label: t('admin.analytics.funnelDownload'), value: counts.avatar_download },
    { label: t('admin.analytics.shares'), value: counts.share_click },
  ];
  const funnelMax = Math.max(1, ...funnel.map((f) => f.value));

  return (
    <div className="adm-rise">
      <section className="adm-stats">
        <div className="adm-stat">
          <div className="adm-stat-label">{t('admin.analytics.pageViews')}</div>
          <div className="adm-stat-value">{views.toLocaleString()}</div>
          <div className="adm-stat-foot">{t('admin.overview.uniqueVisitors')}</div>
        </div>
        <div className="adm-stat">
          <div className="adm-stat-label">{t('admin.analytics.generations')}</div>
          <div className="adm-stat-value">{counts.avatar_generate.toLocaleString()}</div>
          <div className="adm-stat-foot">{t('admin.analytics.perVisitorPrefix')} <b>{views > 0 ? (counts.avatar_generate / views).toFixed(1) : '—'}</b> {t('admin.analytics.perVisitorSuffix')}</div>
        </div>
        <div className="adm-stat">
          <div className="adm-stat-label">{t('admin.analytics.downloads')}</div>
          <div className="adm-stat-value">{counts.avatar_download.toLocaleString()}</div>
          <div className="adm-stat-foot">{t('admin.analytics.downloadedPrefix')} <b>{percent(counts.avatar_download, counts.avatar_generate)}</b> {t('admin.analytics.downloadedSuffix')}</div>
        </div>
        <div className="adm-stat">
          <div className="adm-stat-label">{t('admin.analytics.shares')}</div>
          <div className="adm-stat-value">{counts.share_click.toLocaleString()}</div>
          <div className="adm-stat-foot">{t('admin.analytics.shareRatePrefix')} <b>{percent(counts.share_click, views)}</b> {t('admin.analytics.shareRateSuffix')}</div>
        </div>
      </section>

      <div className="adm-grid-2" style={{ marginTop: 16 }}>
        <section className="adm-card">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">{t('admin.analytics.trendTitle')}</h2>
              <p className="adm-card-desc">{t('admin.analytics.trendPrefix')} <span className="adm-mono" style={{ color: 'var(--a-ink)' }}>{weekTotal.toLocaleString()}</span> {t('admin.analytics.trendSuffix')}</p>
            </div>
            <a href={`/api/admin/events/${id}/analytics?format=csv`} className="adm-btn adm-btn-ghost adm-btn-sm">
              <IconDownload />{t('admin.action.exportCsv')}
            </a>
          </div>
          <div className="adm-card-body">
            <div className="adm-bars" role="img" aria-label={t('admin.analytics.chartAria')}>
              {series.map((d, i) => (
                <div key={d.day} className="adm-bar" title={t('admin.analytics.barTitle', { day: d.day, n: d.count })}>
                  <div className="adm-bar-fill" data-zero={d.count === 0} style={{ height: `${(d.count / maxDay) * 100}%`, animationDelay: `${i * 40}ms` }}>
                    <span className="adm-bar-value">{d.count > 0 ? d.count : ''}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="adm-bar-axis">
              {series.map((d, i) => (
                <span key={d.day} style={i === series.length - 1 ? { color: 'var(--a-ink)', fontWeight: 600 } : undefined}>
                  {i === series.length - 1 ? t('common.today') : d.day.slice(5).replace('-', '/')}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section className="adm-card">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">{t('admin.analytics.funnelTitle')}</h2>
              <p className="adm-card-desc">{t('admin.analytics.funnelDesc')}</p>
            </div>
          </div>
          <div className="adm-card-body">
            <div className="adm-funnel">
              {funnel.map((f, i) => (
                <div key={f.label} className="adm-funnel-row">
                  <span className="adm-muted">{f.label}</span>
                  <div className="adm-funnel-track">
                    <div className="adm-funnel-fill" style={{ width: `${(f.value / funnelMax) * 100}%`, animationDelay: `${i * 60}ms`, opacity: 1 - i * 0.18 }} />
                  </div>
                  <span className="adm-mono" style={{ textAlign: 'right' }}>
                    {f.value.toLocaleString()}
                    {i > 0 && f.value <= views && <span className="adm-faint" style={{ marginLeft: 6, fontSize: 11 }}>{percent(f.value, views)}</span>}
                  </span>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 22, paddingTop: 16, borderTop: '1px solid var(--a-line)', fontSize: 12.5 }} className="adm-faint">
              {t('admin.analytics.totalPrefix')} <span className="adm-mono" style={{ color: 'var(--a-ink)' }}>{generationCount.toLocaleString()}</span> {t('admin.analytics.totalSuffix')}
              {event.generationLimit ? <> · {t('admin.table.limit')} <span className="adm-mono">{event.generationLimit.toLocaleString()}</span></> : null}
              {' '}{t('admin.analytics.privacyNote')}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
