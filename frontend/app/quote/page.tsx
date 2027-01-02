import { Suspense } from 'react';
import { QuoteStorefrontView } from '@/components/quote/QuoteStorefrontView';
import { JsonLdScript } from '@/components/seo/JsonLdScript';
import { SkeletonPanel } from '@/components/ui/SkeletonPanel';
import { fetchQuoteStorefrontInitialData } from '@/lib/quote-server';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export const metadata = buildPageMetadata({
  title: 'Request a Product Quotation | Hardware & CCTV Quote',
  description:
    'Browse CCTV cameras, NVRs, networking gear, and computer hardware or request a custom itemized quotation from ServiceDunia.',
  path: '/quote',
});

async function QuoteStorefrontServer({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const initialData = await fetchQuoteStorefrontInitialData(await searchParams);
  return <QuoteStorefrontView initialData={initialData} />;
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
