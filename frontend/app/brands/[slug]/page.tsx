import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BUSINESS_SETTINGS, CONTENT_STATUS } from '@servicedunia/contracts';
import { getBlogs, getPublicBrandBySlug, getPublicBrands, getPublicSettings, getServices } from '@/lib/api';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';
import { filterServicesByBrand } from '@/lib/laptopCatalogue';
import { BrandDetailView } from '@/components/public/BrandDetailView';
import { JsonLdScript } from '@/components/seo/JsonLdScript';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  try {
    const brand = (await getPublicBrandBySlug(slug)).data;
    if (brand.publicStatus !== CONTENT_STATUS.PUBLISHED) {
      return buildPageMetadata({ title: 'Brand Not Found', description: 'Brand page not found.', path: `/brands/${slug}`, noIndex: true });
    }
    const city = BUSINESS_SETTINGS.address.city;
    const series = (brand.modelFamilies || []).slice(0, 3).map((m) => m.name).join(', ');
    return buildPageMetadata({
      title: `${brand.name} Repair in ${city} | ${BUSINESS_SETTINGS.brandName}`,
      description: `Independent ${brand.name}${series ? ` (${series})` : ''} diagnostics and repair services in ${city}, ${BUSINESS_SETTINGS.address.district}.`,
      path: `/brands/${slug}`,
    });
  } catch {
    return buildPageMetadata({ title: 'Brand Not Found', description: 'Brand page not found.', path: `/brands/${slug}`, noIndex: true });
  }
}

export async function generateStaticParams() {
  try {
    return (await getPublicBrands())
      .data.filter((b) => b.publicStatus === CONTENT_STATUS.PUBLISHED)
      .map((b) => ({ slug: b.slug }));
  } catch {
    return [];
  }
}

export default async function BrandDetailPage({ params }: Props) {
  const { slug } = await params;
  const [brandRes, servicesRes, blogsRes, settings] = await Promise.all([
    getPublicBrandBySlug(slug).catch(() => null),
    getServices().catch(() => ({ data: [] })),
    getBlogs().catch(() => ({ data: [] })),
    getPublicSettings(),
  ]);

  const brand = brandRes?.data || null;
  if (!brand || brand.publicStatus !== CONTENT_STATUS.PUBLISHED) notFound();

  const matchingServices = filterServicesByBrand(servicesRes.data || [], brand.slug);
  const needle = brand.name.toLowerCase();
  const taggedGuides = (blogsRes.data || []).filter(
    (b) => b.title.toLowerCase().includes(needle) || (b.tags || []).some((t) => t.toLowerCase().includes(brand.slug)),
  );
  const guides = (taggedGuides.length > 0 ? taggedGuides : blogsRes.data || []).slice(0, 3);

  const breadcrumbs = [
    { label: 'Home', href: '/' },
    { label: 'Services', href: '/services' },
    { label: brand.name, href: `/brands/${brand.slug}` },
  ];

  return (
    <>
      <JsonLdScript data={buildBreadcrumbJsonLd(breadcrumbs)} />
      <BrandDetailView brand={brand} services={matchingServices} guides={guides} settings={settings} breadcrumbs={breadcrumbs} />
    </>
  );
}
