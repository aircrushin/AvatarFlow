import Link from 'next/link';
import { repos } from '@/lib/db';
import { effectiveStatus } from '@/lib/events';
import { relativeTime } from '@/lib/format';
import { createTranslator, LOCALE_TAGS } from '@/lib/i18n';
import { getServerLocale } from '@/lib/i18n/server';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { IconArrowRight, IconPlus, IconSparkle } from '@/components/admin/icons';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export default async function AdminOverview() {
  const locale = await getServerLocale();
  const t = createTranslator(locale);
  const events = await repos().events.list();
  const perEvent = await Promise.all(
    events.map(async (e) => {
      const [generations, counts] = await Promise.all([
        repos().generations.countForEvent(e.id),
        repos().analytics.countByType(e.id),
      ]);
      return { event: e, status: effectiveStatus(e), generations, views: counts.page_view, downloads: counts.avatar_download };
    }),
  );

  const sum = (key: 'generations' | 'views' | 'downloads') => perEvent.reduce((a, r) => a + r[key], 0);
  const active = perEvent.filter((r) => r.status === 'active').length;
  const drafts = perEvent.filter((r) => r.status === 'draft').length;
  const views = sum('views');
  const generations = sum('generations');
  const downloads = sum('downloads');

  const recent = [...perEvent]
    .sort((a, b) => Date.parse(b.event.updatedAt) - Date.parse(a.event.updatedAt))
    .slice(0, 6);

  const today = new Date().toLocaleDateString(LOCALE_TAGS[locale], { month: 'long', day: 'numeric', weekday: 'long' });

  return (
    <main className="adm-page">
      <header className="adm-head adm-rise">
        <div>
          <div className="adm-crumbs">{today}</div>
          <h1 className="adm-title">{t('admin.overview.title')}</h1>
          <p className="adm-sub">{t('admin.overview.subtitle')}</p>
        </div>
        <div className="adm-head-actions">
          <Link href="/admin/events/new" className="adm-btn adm-btn-lime"><IconPlus />{t('admin.action.newEvent')}</Link>
        </div>
      </header>

      <section className="adm-stats adm-rise adm-rise-1">
        <div className="adm-stat">
          <div className="adm-stat-label">{t('admin.overview.totalEvents')}</div>
          <div className="adm-stat-value">{events.length.toLocaleString()}</div>
          <div className="adm-stat-foot">{t('admin.overview.draftsPrefix')} <b>{drafts}</b> {t('admin.overview.draftsSuffix')}</div>
        </div>
        <div className="adm-stat">
          <div className="adm-stat-label"><span className="adm-badge" data-status="active" style={{ height: 18, fontSize: 11 }}>{t('common.status.active')}</span></div>
          <div className="adm-stat-value">{active.toLocaleString()}</div>
          <div className="adm-stat-foot">{t('admin.overview.activeFoot')}</div>
        </div>
        <div className="adm-stat">
          <div className="adm-stat-label">{t('admin.overview.views')}</div>
          <div className="adm-stat-value">{views.toLocaleString()}</div>
          <div className="adm-stat-foot">{t('admin.overview.uniqueVisitors')}</div>
        </div>
        <div className="adm-stat">
          <div className="adm-stat-label">{t('admin.overview.generations')}</div>
          <div className="adm-stat-value">{generations.toLocaleString()}</div>
          <div className="adm-stat-foot">{t('admin.overview.downloadsPrefix')} <b>{downloads.toLocaleString()}</b> {t('admin.overview.downloadsSuffix')}</div>
        </div>
      </section>

      <section className="adm-card adm-rise adm-rise-2" style={{ marginTop: 20, overflow: 'hidden' }}>
        <div className="adm-card-head">
          <div>
            <h2 className="adm-card-title">{t('admin.overview.recent')}</h2>
            <p className="adm-card-desc">{t('admin.overview.recentDesc')}</p>
          </div>
          {events.length > 0 && (
            <Link href="/admin/events" className="adm-btn adm-btn-quiet adm-btn-sm">{t('admin.overview.allEvents')}<IconArrowRight /></Link>
          )}
        </div>

        {events.length === 0 ? (
          <div className="adm-empty">
            <div className="adm-empty-art"><IconSparkle /></div>
            <h3>{t('admin.overview.emptyTitle')}</h3>
            <p>{t('admin.overview.emptyDesc')}</p>
            <Link href="/admin/events/new" className="adm-btn"><IconPlus />{t('admin.action.newEvent')}</Link>
          </div>
        ) : (
          <table className="adm-table">
            <thead>
              <tr>
                <th>{t('admin.table.event')}</th>
                <th style={{ width: 120 }}>{t('admin.table.status')}</th>
                <th style={{ width: 110, textAlign: 'right' }}>{t('admin.table.views')}</th>
                <th style={{ width: 110, textAlign: 'right' }}>{t('admin.table.generations')}</th>
                <th style={{ width: 150, textAlign: 'right' }}>{t('admin.table.updated')}</th>
              </tr>
            </thead>
            <tbody>
              {recent.map(({ event: e, status, views: v, generations: g }) => (
                <tr key={e.id} className="adm-row-link">
                  <td>
                    <Link href={`/admin/events/${e.id}`} className="adm-row-cover adm-cell-title">{e.name}</Link>
                    <div className="adm-cell-sub adm-mono">/e/{e.slug}</div>
                  </td>
                  <td><StatusBadge status={status} locale={locale} /></td>
                  <td className="adm-mono" style={{ textAlign: 'right', fontSize: 13 }}>{v.toLocaleString()}</td>
                  <td className="adm-mono" style={{ textAlign: 'right', fontSize: 13 }}>{g.toLocaleString()}</td>
                  <td className="adm-faint" style={{ textAlign: 'right', fontSize: 12.5 }}>{relativeTime(e.updatedAt, undefined, locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}
