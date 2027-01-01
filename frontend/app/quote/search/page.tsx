import { Suspense } from 'react';
import { QuoteSearchView } from '@/components/quote/QuoteSearchView';
import { SkeletonPanel } from '@/components/ui/SkeletonPanel';
import { buildPageMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export const metadata = buildPageMetadata({
  title: 'Search Catalogue',
  description: 'Search ServiceDunia CCTV and hardware products.',
  path: '/quote/search',
  noIndex: true,
});

export default function QuoteSearchPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-3 py-4 sm:px-6 lg:px-8"><SkeletonPanel variant="cards" label="Loading search" /></div>}>
      <QuoteSearchView />
    </Suspense>
  );
}
