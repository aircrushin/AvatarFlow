import { notFound } from 'next/navigation';
import { repos } from '@/lib/db';
import { createTranslator } from '@/lib/i18n';
import { getServerLocale } from '@/lib/i18n/server';
import { QrPanel, LogoUpload } from './widgets';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export default async function AssetsPage({ params }: { params: Promise<{ id: string }> }) {
  const locale = await getServerLocale();
  const t = createTranslator(locale);
  const { id } = await params;
  const event = await repos().events.getById(id);
  if (!event) notFound();

  return (
    <div className="adm-grid-2 adm-grid-2-alt adm-rise">
      <section className="adm-card">
        <div className="adm-card-head">
          <div>
            <h2 className="adm-card-title">{t('admin.assets.logoTitle')}</h2>
            <p className="adm-card-desc">{t('admin.assets.logoDesc')}</p>
          </div>
        </div>
        <div className="adm-card-body">
          <LogoUpload eventId={event.id} currentUrl={event.theme.logoUrl} />
        </div>
      </section>

      <section className="adm-card">
        <div className="adm-card-head">
          <div>
            <h2 className="adm-card-title">{t('admin.assets.qrTitle')}</h2>
            <p className="adm-card-desc">{t('admin.assets.qrDesc')}</p>
          </div>
        </div>
        <div className="adm-card-body">
          <QrPanel eventId={event.id} slug={event.slug} />
        </div>
      </section>
    </div>
  );
}
