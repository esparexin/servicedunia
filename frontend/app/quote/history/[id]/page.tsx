import { QuoteHistoryDetailView } from '@/components/quote/QuoteHistoryDetailView';
import { buildPageMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };

export const metadata = buildPageMetadata({
  title: 'Quotation Details',
  description: 'Private guest quotation document and PDF view.',
  path: '/quote/history',
  noIndex: true,
});

export default async function QuoteHistoryDetailPage({ params }: Props) {
  const { id } = await params;
  return <QuoteHistoryDetailView id={id} />;
}
