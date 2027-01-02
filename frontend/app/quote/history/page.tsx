import { QuoteHistoryView } from '@/components/quote/QuoteHistoryView';
import { buildPageMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export const metadata = buildPageMetadata({
  title: 'Quotation History',
  description: 'Private guest quotation history and PDF downloads.',
  path: '/quote/history',
  noIndex: true,
});

export default function QuoteHistoryPage() {
  return <QuoteHistoryView />;
}
