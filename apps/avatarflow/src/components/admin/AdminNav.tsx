'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useI18n } from '@/components/I18nProvider';
import { IconEvents, IconOverview, IconPlus } from './icons';

export function AdminNav() {
  const pathname = usePathname();
  const { t } = useI18n();
  const items = [
    { href: '/admin', label: t('admin.nav.overview'), icon: IconOverview, match: (p: string) => p === '/admin' },
    {
      href: '/admin/events',
      label: t('admin.nav.events'),
      icon: IconEvents,
      match: (p: string) => p.startsWith('/admin/events') && p !== '/admin/events/new',
    },
    { href: '/admin/events/new', label: t('admin.action.newEvent'), icon: IconPlus, match: (p: string) => p === '/admin/events/new' },
  ];

  return (
    <nav className="adm-nav" aria-label={t('admin.nav.aria')}>
      <div className="adm-nav-label">{t('admin.nav.workspace')}</div>
      {items.map(({ href, label, icon: Icon, match }) => (
        <Link key={href} href={href} className="adm-nav-item" aria-current={match(pathname) ? 'page' : undefined}>
          <Icon />
          {label}
        </Link>
      ))}
    </nav>
  );
}
