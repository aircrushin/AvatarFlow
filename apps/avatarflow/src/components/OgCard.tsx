import { SITE_NAME, SITE_URL } from '@/lib/seo';

/**
 * Shared Satori-compatible social card layout.
 * Text is ASCII-only so it renders with the built-in font without bundling a
 * CJK font (keeps edge image routes lightweight and portable).
 */
export function OgCard({
  headline,
  highlight,
  subline,
}: {
  headline: string;
  highlight: string;
  subline: string;
}) {
  const rawHost = SITE_URL.replace(/^https?:\/\//, '').replace(/\/+$/, '');
  const isTempHost =
    rawHost.endsWith('.workers.dev') ||
    rawHost.startsWith('localhost') ||
    rawHost.startsWith('127.0.0.1');
  const host = isTempHost ? `${SITE_NAME} · Brand avatar engagement` : rawHost;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        background: '#16181d',
        color: '#f7f8f5',
        padding: '72px 80px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', fontSize: 30, fontWeight: 700 }}>
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            background: '#c8f056',
            marginRight: 16,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#16181d',
          }}
        >
          A
        </div>
        {SITE_NAME}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.1, letterSpacing: '-0.03em' }}>
          {headline}
        </div>
        <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.1, letterSpacing: '-0.03em', color: '#c8f056' }}>
          {highlight}
        </div>
        <div style={{ fontSize: 28, color: '#b9bec7', marginTop: 28 }}>{subline}</div>
      </div>

      <div style={{ display: 'flex', fontSize: 24, color: '#8b9099' }}>{host}</div>
    </div>
  );
}
