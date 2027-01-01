import { QuoteStorefrontView } from '@/components/quote/QuoteStorefrontView';
import { JsonLdScript } from '@/components/seo/JsonLdScript';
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
      <QuoteStorefrontView />
    </>
  );
}
