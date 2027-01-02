import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { QuoteCategoryLandingView } from '@/components/quote/QuoteCategoryLandingView';
import { JsonLdScript } from '@/components/seo/JsonLdScript';
import { fetchStoreSections, getQuoteCategoryPageData } from '@/lib/quote-server';
import { buildBreadcrumbJsonLd, buildCollectionJsonLd, buildPageMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ slug: string }> };

function slugToTitle(slug: string): string {
  return slug.split('-').filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { category, missing } = await getQuoteCategoryPageData(slug);
  const name = category?.name || slugToTitle(slug) || 'Hardware Category';
  return buildPageMetadata({
    title: category?.seo?.metaTitle || `${name} | Request Hardware Quotation`,
    description:
      category?.seo?.metaDescription ||
      category?.description?.trim() ||
      `Explore ${name} hardware options, specifications, and custom quotation estimates from ServiceDunia.`,
    path: `/quote/category/${slug}`,
    canonicalUrl: category?.seo?.canonicalUrl,
    ogImage: category?.seo?.ogImage || category?.imageUrl || undefined,
    noIndex: missing,
  });
}

export default async function QuoteCategoryPage({ params }: Props) {
  const { slug } = await params;
  const data = await getQuoteCategoryPageData(slug);
  if (data.missing) notFound();

  const cat = data.category;
  return (
    <>
      {cat && (
        <JsonLdScript
          data={[
            buildCollectionJsonLd({
              name: cat.seo?.metaTitle || cat.name,
              description: cat.seo?.metaDescription || cat.description || `${cat.name} quotation catalogue`,
              path: `/quote/category/${cat.slug}`,
              imageUrls: cat.imageUrl ? [cat.imageUrl] : [],
            }),
            buildBreadcrumbJsonLd([
              { label: 'Home', href: '/' },
              { label: 'Get Quote', href: '/quote' },
              ...data.ancestors.map((a) => ({ label: a.name, href: `/quote/category/${a.slug}` })),
              { label: cat.name, href: `/quote/category/${cat.slug}` },
            ]),
          ]}
        />
      )}
      <QuoteCategoryLandingView data={data} sections={cat ? await fetchStoreSections('category', [cat.id]) : []} />
    </>
  );
}
