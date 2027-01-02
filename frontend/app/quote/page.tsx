import { Suspense } from 'react';
import { QuoteStorefrontView } from '@/components/quote/QuoteStorefrontView';
import { JsonLdScript } from '@/components/seo/JsonLdScript';
import { SkeletonPanel } from '@/components/ui/SkeletonPanel';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';

export const revalidate = 60;

export const metadata = buildPageMetadata({
  title: 'Request a Product Quotation | Hardware & CCTV Quote',
  description:
    'Browse CCTV cameras, NVRs, networking gear, and computer hardware or request a custom itemized quotation from ServiceDunia.',
  path: '/quote',
});

export default function QuotePage() {
  return (
    <>
      <JsonLdScript
        data={buildBreadcrumbJsonLd([
          { label: 'Home', href: '/' },
          { label: 'Get Quote', href: '/quote' },
        ])}
      />
      <Suspense fallback={<div className="mx-auto max-w-7xl px-3 py-6 sm:px-6 lg:px-8"><SkeletonPanel variant="cards" label="Loading quote storefront" /></div>}>
        <QuoteStorefrontView />
      </Suspense>
    </>
  );
}
