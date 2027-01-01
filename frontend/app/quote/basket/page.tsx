import { QuoteBasketView } from '@/components/quote/QuoteBasketView';
import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Your Quote Basket',
  description: 'Review selected hardware items and submit a quotation request.',
  path: '/quote/basket',
  noIndex: true,
});

export default async function QuoteBasketPage({
  searchParams,
}: {
  searchParams: Promise<{ unlisted?: string }>;
}) {
  const { unlisted } = await searchParams;
  return <QuoteBasketView defaultUnlistedOpen={unlisted === '1'} />;
}
