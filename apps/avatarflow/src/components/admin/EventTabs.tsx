'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useI18n } from '@/components/I18nProvider';
import { IconChart, IconCheck, IconCopy, IconImage, IconSliders } from './icons';

export function CopyLinkButton({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);
  const { t } = useI18n();
  return (
    <button
      type="button"
      className="adm-btn adm-btn-ghost"
      onClick={async () => {
        await navigator.clipboard.writeText(new URL(path, window.location.origin).toString());
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      }}
    >
      {copied ? <IconCheck /> : <IconCopy />}
      {copied ? t('common.copied') : t('common.copyLink')}
    </button>
  );
}

export function EventTabs({ id }: { id: string }) {
  const pathname = usePathname();
  const { t } = useI18n();
  const base = `/admin/events/${id}`;
  const tabs = [
    { href: base, label: t('admin.tab.settings'), icon: IconSliders },
    { href: `${base}/analytics`, label: t('admin.tab.analytics'), icon: IconChart },
    { href: `${base}/assets`, label: t('admin.tab.assets'), icon: IconImage },
  ];
  return (
    <nav className="adm-tabs" aria-label={t('admin.tab.aria')}>
      {tabs.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} className="adm-tab" aria-current={pathname === href ? 'page' : undefined}>
          <Icon />
          {label}
        </Link>
      ))}
    </nav>
  );
}
