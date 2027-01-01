import type { Metadata } from 'next';
import { QuoteProductDetailView } from '@/components/quote/QuoteProductDetailView';
import { buildPageMetadata } from '@/lib/seo';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const label = slug
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
  return buildPageMetadata({
    title: `${label || 'Product Details'} | Request Quotation`,
    description: `Inspect hardware specifications and request an itemized quotation for ${label || 'this product'} from ServiceDunia.`,
    path: `/quote/${slug}`,
  });
}

export default async function QuoteProductDetailPage({ params }: Props) {
  const { slug } = await params;
  return <QuoteProductDetailView slug={slug} />;
}
