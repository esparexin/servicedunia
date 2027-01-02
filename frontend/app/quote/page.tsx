import type { Metadata } from 'next';
import { Suspense } from 'react';
import { parseQuoteCatalogueRouteState } from '@servicedunia/contracts';
import { QuoteStorefrontView } from '@/components/quote/QuoteStorefrontView';
import { JsonLdScript } from '@/components/seo/JsonLdScript';
import { SkeletonPanel } from '@/components/ui/SkeletonPanel';
import { fetchStoreSections, fetchQuoteStorefrontInitialData } from '@/lib/quote-server';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const route = parseQuoteCatalogueRouteState(await searchParams);
  const hasFilters = Boolean(route.category || route.brand || route.specs || route.q || route.viewAll || route.page > 1);
  const isPureCategory = Boolean(route.category && !route.brand && !route.specs && !route.q && route.page <= 1);
  return buildPageMetadata({
    title: 'Request a Product Quotation | Hardware & CCTV Quote',
    description:
      'Browse CCTV cameras, NVRs, networking gear, and computer hardware or request a custom itemized quotation from ServiceDunia.',
    path: isPureCategory ? `/quote/category/${route.category}` : '/quote',
    noIndex: hasFilters,
  });
}

async function QuoteStorefrontServer({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const [initialData, sections] = await Promise.all([
    fetchQuoteStorefrontInitialData(params),
    parseQuoteCatalogueRouteState(params).isListing ? [] : fetchStoreSections('discovery'),
  ]);
  return <QuoteStorefrontView sections={sections} initialData={initialData} />;
}

export default function QuotePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <>
      <JsonLdScript
        data={buildBreadcrumbJsonLd([
          { label: 'Home', href: '/' },
          { label: 'Get Quote', href: '/quote' },
        ])}
      />
      <Suspense fallback={<div className="mx-auto max-w-7xl px-3 py-6 sm:px-6 lg:px-8"><SkeletonPanel variant="cards" label="Loading quote storefront" /></div>}>
        <QuoteStorefrontServer searchParams={searchParams} />
      </Suspense>
    </>
  );
}
