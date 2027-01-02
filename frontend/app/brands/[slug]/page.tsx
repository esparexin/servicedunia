import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { BUSINESS_SETTINGS, CONTENT_STATUS } from '@servicedunia/contracts';
import { EMPTY_PAGINATION, getBlogs, getPublicBrandBySlug, getPublicBrands, getPublicModels, getPublicSettings, getServices } from '@/lib/api';
import { buildBrandFaqs } from '@/lib/brandKnowledge';
import { buildBrandSeoMetadata } from '@/lib/brandMetadata';
import { filterServicesByBrand } from '@/lib/laptopCatalogue';
import { pickPrimaryImageUrl } from '@/lib/media';
import { isNotFoundError } from '@/lib/public-cache';
import { buildBreadcrumbJsonLd, buildCollectionJsonLd, buildFaqJsonLd, buildPageMetadata } from '@/lib/seo';
import { BrandDetailView } from '@/components/public/BrandDetailView';
import { JsonLdScript } from '@/components/seo/JsonLdScript';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  try {
    const [brandRes, settings] = await Promise.all([getPublicBrandBySlug(slug), getPublicSettings()]);
    const brand = brandRes.data;
    if (brand.publicStatus !== CONTENT_STATUS.PUBLISHED) {
      return buildPageMetadata({ title: 'Brand Not Found', description: 'Brand page not found.', path: `/brands/${slug}`, noIndex: true });
    }
    const seo = buildBrandSeoMetadata(brand);
    return buildPageMetadata({
      title: seo.title,
      description: seo.description,
      path: `/brands/${brand.slug}`,
      ogImage: pickPrimaryImageUrl(settings.centerGallery) || pickPrimaryImageUrl(settings.heroGallery),
    });
  } catch (err) {
    if (isNotFoundError(err)) {
      return buildPageMetadata({ title: 'Brand Not Found', description: 'Brand page not found.', path: `/brands/${slug}`, noIndex: true });
    }
    return buildPageMetadata({ title: `${slug.replace(/-/g, ' ')} Repair in ${BUSINESS_SETTINGS.address.city}`, description: `Device diagnostics and repair in ${BUSINESS_SETTINGS.address.city}.`, path: `/brands/${slug}` });
  }
}

export async function generateStaticParams() {
  try {
    return (await getPublicBrands()).data.filter((b) => b.publicStatus === CONTENT_STATUS.PUBLISHED).map((b) => ({ slug: b.slug }));
  } catch {
    return [];
  }
}

export default async function BrandDetailPage({ params }: Props) {
  const { slug } = await params;
  const relatedPromise = Promise.all([
    getServices().catch(() => ({ data: [] })),
    getBlogs().catch(() => ({ data: [] })),
    getPublicBrands().catch(() => ({ data: [] })),
    getPublicModels({ brandSlug: slug.trim().toLowerCase(), limit: 24 }).catch(() => ({ data: { items: [], pagination: EMPTY_PAGINATION } })),
    getPublicSettings(),
  ]);
  let brand: Awaited<ReturnType<typeof getPublicBrandBySlug>>['data'] | null = null;
  try {
    brand = (await getPublicBrandBySlug(slug)).data;
  } catch (err) {
    if (isNotFoundError(err)) notFound();
    throw err;
  }
  if (!brand || brand.publicStatus !== CONTENT_STATUS.PUBLISHED) notFound();
  if (brand.slug !== slug.trim().toLowerCase()) permanentRedirect(`/brands/${brand.slug}`);

  const [servicesRes, blogsRes, allBrandsRes, modelsRes, settings] = await relatedPromise;

  const matchingServices = filterServicesByBrand(servicesRes.data || [], brand.slug);
  const needle = brand.name.toLowerCase();
  const taggedGuides = (blogsRes.data || []).filter(
    (b) =>
      b.relatedBrandSlugs?.includes(brand.slug) ||
      b.title.toLowerCase().includes(needle) ||
      (b.tags || []).some((t) => t.toLowerCase().includes(brand.slug)),
  );
  const guides = (taggedGuides.length > 0 ? taggedGuides : blogsRes.data || []).slice(0, 4);
  const relatedBrands = (allBrandsRes.data || []).filter(
    (b) => b.slug !== brand.slug && (b.slug === brand.parentBrandSlug || b.parentBrandSlug === brand.slug),
  );
  const faqs = buildBrandFaqs(brand);
  const breadcrumbs = [{ label: 'Home', href: '/' }, { label: 'Services', href: '/services' }, { label: brand.name, href: `/brands/${brand.slug}` }];
  const seo = buildBrandSeoMetadata(brand);
  const brandPageLd = buildCollectionJsonLd({
    name: `${brand.name} Repair & Diagnostics in ${BUSINESS_SETTINGS.address.city}`,
    description: seo.description,
    path: `/brands/${brand.slug}`,
    settings,
    type: 'WebPage',
  });

  return (
    <>
      <JsonLdScript data={[brandPageLd, buildBreadcrumbJsonLd(breadcrumbs), buildFaqJsonLd(faqs)]} />
      <BrandDetailView brand={brand} models={modelsRes.data.items} services={matchingServices} relatedBrands={relatedBrands} guides={guides} faqs={faqs} settings={settings} breadcrumbs={breadcrumbs} />
    </>
  );
}
