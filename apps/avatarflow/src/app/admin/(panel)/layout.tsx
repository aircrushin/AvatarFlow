import Link from 'next/link';
import { redirect } from 'next/navigation';
import LocaleSwitcher from '@/components/LocaleSwitcher';
import { createTranslator } from '@/lib/i18n';
import { getServerLocale } from '@/lib/i18n/server';
import { isAdmin } from '@/lib/auth';
import { LogoutButton } from '@/components/LogoutButton';
import { AdminNav } from '@/components/admin/AdminNav';
import { IconExternal } from '@/components/admin/icons';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Server-side gate: unauthenticated users never receive admin UI.
  if (!(await isAdmin())) redirect('/admin/login');

  const locale = await getServerLocale();
  const t = createTranslator(locale);

  return (
    <>
      <aside className="adm-side">
        <Link href="/admin" className="adm-brand">
          <span className="adm-brand-mark">A</span>
          AvatarFlow
          <small>{t('admin.brand.console')}</small>
        </Link>
        <AdminNav />
        <div className="adm-side-foot">
          <Link href="/" target="_blank" className="adm-nav-item">
            <IconExternal />
            {t('common.viewSite')}
          </Link>
          <LogoutButton />
          <LocaleSwitcher
            variant="inline"
            style={{ marginTop: 8, alignSelf: 'flex-start', background: 'rgba(255,255,255,0.05)', borderColor: '#3a3d43', color: '#c4c8bf' }}
          />
        </div>
      </aside>
      <div className="adm-main">{children}</div>
    </>
  );
}
