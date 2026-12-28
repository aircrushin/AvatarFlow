import { NextResponse } from 'next/server';
import { absoluteUrl, GITHUB_URL, SITE_NAME } from '@/lib/seo';

/**
 * Concise, machine-readable site overview for AI search assistants.
 * Complements robots.txt / sitemap.xml without affecting HTML indexing.
 */
export async function GET() {
  const body = [
    `# ${SITE_NAME}`,
    '',
    `> ${SITE_NAME} is a brand avatar engagement platform. Upload a logo, extract brand colors, and launch a QR-code mobile avatar experience in minutes. All 20 built-in avatar styles are CC0 1.0 commercial-safe; attendees need no app or personal account.`,
    '',
    '## Key pages',
    `- [Home (English)](${absoluteUrl('/')}): Product overview, capabilities, pricing and FAQ.`,
    `- [Interactive Brand Studio](${absoluteUrl('/try')}): No-login avatar studio with logo color extraction and 1024px PNG export.`,
    `- [Live demos](${absoluteUrl('/showcase')}): Published brand avatar campaign showcases.`,
    `- [中文首页](${absoluteUrl('/zh')}): 中文产品与定价说明。`,
    `- [日本語ホーム](${absoluteUrl('/ja')}): 日本語の製品概要。`,
    `- [Product Hunt Launch Day demo](${absoluteUrl('/e/product-hunt-launch')}): Example campaign.`,
    '',
    '## Contact & source',
    `- Source repository: ${GITHUB_URL}`,
    `- Sitemap: ${absoluteUrl('/sitemap.xml')}`,
    '',
  ].join('\n');

  return new NextResponse(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
