import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { QuoteProductDetailView } from '@/components/quote/QuoteProductDetailView';
import { JsonLdScript } from '@/components/seo/JsonLdScript';
import { fetchStoreSections, getQuoteProductPageData } from '@/lib/quote-server';
import { buildBreadcrumbJsonLd, buildPageMetadata, buildQuoteProductJsonLd } from '@/lib/seo';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ slug: string }> };

function slugToFallbackLabel(slug: string): string {
  return slug.split('-').filter(Boolean).map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(' ');
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { product, missing } = await getQuoteProductPageData(slug);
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
  const pageData = await getQuoteProductPageData(slug);
  if (pageData.missing) notFound();
  return (
    <>
      {pageData.product && (
        <JsonLdScript
          data={[
            buildQuoteProductJsonLd(pageData.product),
            buildBreadcrumbJsonLd([
              { label: 'Home', href: '/' },
              { label: 'Get Quote', href: '/quote' },
              { label: pageData.product.name, href: `/quote/${pageData.product.slug}` },
            ]),
          ]}
        />
      )}
      <QuoteProductDetailView sections={pageData.product ? await fetchStoreSections('product', pageData.product.categories.map(c => c.id)) : []} key={slug} slug={slug} initialData={pageData} />
    </>
  );
}
