import type { Metadata } from 'next';
import { createTranslator, LOCALE_TAGS } from '@/lib/i18n';
import { getServerLocale } from '@/lib/i18n/server';
import { repos } from '@/lib/db';
import { absoluteUrl, isIndexableDemo, jsonLd, SITE_NAME } from '@/lib/seo';
import EventIntroClient from './EventIntroClient';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Curated demo campaigns are indexable landing pages; user-created event
 * instances stay noindex so transient / thin content never dilutes SEO.
 * All event pages keep accurate titles + Open Graph tags for social sharing.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const locale = await getServerLocale();
  const t = createTranslator(locale);
  const indexable = isIndexableDemo(slug);

  let name = t('public.event.default.name');
  let description = t('public.event.default.description');

  try {
    const event = await repos().events.getBySlug(slug);
    if (event) {
      name = event.name;
      description =
        event.subtitle ||
        (event.description || '').slice(0, 120) ||
        description;
    }
  } catch {
    // If the data layer is unreachable, fall back to generic metadata rather
    // than failing the whole page.
  }

  const title = `${name} · ${SITE_NAME}`;
  const canonical = absoluteUrl(`/e/${slug}`);
  return {
    title: { absolute: title },
    description,
    ...(indexable
      ? {
          alternates: { canonical },
          robots: { index: true, follow: true },
        }
      : { robots: { index: false, follow: false } }),
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      url: canonical,
      title,
      description,
      locale: LOCALE_TAGS[locale].replace('-', '_'),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}

export default async function EventIntroPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const locale = await getServerLocale();
  const indexable = isIndexableDemo(slug);
  let structuredData: unknown = null;

  if (indexable) {
    try {
      const event = await repos().events.getBySlug(slug);
      if (event) {
        const url = absoluteUrl(`/e/${slug}`);
        const origin = absoluteUrl('/');
        const page: Record<string, unknown> = {
          '@type': 'WebPage',
          '@id': `${url}#webpage`,
          url,
          name: event.name,
          description: event.description || event.subtitle || '',
          inLanguage: LOCALE_TAGS[locale],
          isPartOf: { '@id': `${origin}#website` },
          breadcrumb: { '@id': `${url}#breadcrumb` },
        };
        const graph: Record<string, unknown>[] = [
          {
            '@type': 'BreadcrumbList',
            '@id': `${url}#breadcrumb`,
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: SITE_NAME, item: origin },
              { '@type': 'ListItem', position: 2, name: createTranslator(locale)('public.seo.showcaseTitle'), item: absoluteUrl('/showcase') },
              { '@type': 'ListItem', position: 3, name: event.name, item: url },
            ],
          },
          page,
        ];
        if (event.startsAt || event.endsAt) {
          graph.push({
            '@type': 'Event',
            name: event.name,
            description: event.description || event.subtitle || '',
            url,
            image: absoluteUrl('/opengraph-image'),
            eventAttendanceMode: 'https://schema.org/OnlineEventAttendanceMode',
            ...(event.startsAt ? { startDate: event.startsAt } : {}),
            ...(event.endsAt ? { endDate: event.endsAt } : {}),
            location: {
              '@type': 'VirtualLocation',
              url,
            },
            organizer: { '@id': `${origin}#organization` },
          });
        }
        structuredData = { '@context': 'https://schema.org', '@graph': graph };
      }
    } catch {
      // Structured data is progressive enhancement; never fail the page.
    }
  }

  return (
    <>
      {structuredData ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }} />
      ) : null}
      <EventIntroClient slug={slug} />
    </>
  );
}
