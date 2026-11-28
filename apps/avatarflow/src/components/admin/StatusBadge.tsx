import { translate, type Locale, type MessageKey } from '@/lib/i18n';
import type { EventStatus } from '@/lib/types';

/** Legacy Chinese labels kept for compatibility; prefer statusLabel() for UI. */
export const STATUS_LABEL: Record<EventStatus, string> = {
  draft: translate('zh', 'common.status.draft'),
  active: translate('zh', 'common.status.active'),
  paused: translate('zh', 'common.status.paused'),
  expired: translate('zh', 'common.status.expired'),
};

export function statusLabel(status: EventStatus, locale: Locale): string {
  return translate(locale, `common.status.${status}` as MessageKey);
}

export function StatusBadge({ status, locale = 'zh' }: { status: EventStatus; locale?: Locale }) {
  return (
    <span className="adm-badge" data-status={status}>
      {statusLabel(status, locale)}
    </span>
  );
}
