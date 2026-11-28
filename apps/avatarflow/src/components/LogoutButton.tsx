'use client';

import { useRouter } from 'next/navigation';
import { useI18n } from './I18nProvider';
import { IconLogout } from './admin/icons';

export function LogoutButton() {
  const router = useRouter();
  const { t } = useI18n();
  return (
    <button
      type="button"
      className="adm-nav-item"
      onClick={async () => {
        await fetch('/api/admin/logout', { method: 'POST' });
        router.push('/admin/login');
        router.refresh();
      }}
    >
      <IconLogout />
      {t('common.logout')}
    </button>
  );
}
