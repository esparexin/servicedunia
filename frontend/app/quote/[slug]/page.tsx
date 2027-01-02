import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { API_ENDPOINTS, type PublicQuoteProductDto } from '@servicedunia/contracts';
import { QuoteProductDetailView } from '@/components/quote/QuoteProductDetailView';
import { API_BASE } from '@/lib/http-client';
import { fetchPublicResource, isNotFoundError } from '@/lib/public-cache';
import { buildPageMetadata } from '@/lib/seo';

type Props = { params: Promise<{ slug: string }> };

function slugToFallbackLabel(slug: string): string {
  return slug.split('-').filter(Boolean).map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(' ');
}

async function fetchProductMetaOrNull(slug: string): Promise<{ product: PublicQuoteProductDto | null; missing: boolean }> {
  try {
    const res = await fetchPublicResource<{ data?: PublicQuoteProductDto }>(
      `${API_BASE}${API_ENDPOINTS.PUBLIC.QUOTE_PRODUCT_BY_SLUG(slug)}`,
      { cacheKey: `quote-meta:${slug}`, tags: ['quote-products'] },
    );
    const product = res.payload?.data ?? null;
    return { product, missing: product === null };
  } catch (err: unknown) {
    return { product: null, missing: isNotFoundError(err) };
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { product, missing } = await fetchProductMetaOrNull(slug);
  const label = product?.name || slugToFallbackLabel(slug) || 'Product Details';
  const primaryImage = product?.images?.find((i) => i.isPrimary)?.url || product?.images?.[0]?.url;
  return buildPageMetadata({
    title: `${label} | Request Quotation`,
    description: product?.description?.trim()
      ? product.description.trim().slice(0, 155)
      : `Inspect hardware specifications and request an itemized quotation for ${label} from ServiceDunia.`,
    path: `/quote/${slug}`,
    noIndex: missing,
    ...(primaryImage ? { ogImage: primaryImage } : {}),
  });
}

export default async function QuoteProductDetailPage({ params }: Props) {
  const { slug } = await params;
  const { missing } = await fetchProductMetaOrNull(slug);
  if (missing) notFound();
  return <QuoteProductDetailView slug={slug} />;
}
