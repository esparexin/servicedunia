import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BUSINESS_SETTINGS, CONTENT_STATUS, type FaqItemDto } from '@servicedunia/contracts';
import { getBlogs, getPublicBrandBySlug, getPublicBrands, getPublicSettings, getServices } from '@/lib/api';
import { isNotFoundError } from '@/lib/public-cache';
import { buildBreadcrumbJsonLd, buildFaqJsonLd, buildPageMetadata } from '@/lib/seo';
import { filterServicesByBrand } from '@/lib/laptopCatalogue';
import { BrandDetailView } from '@/components/public/BrandDetailView';
import { JsonLdScript } from '@/components/seo/JsonLdScript';

export const revalidate = 300;
type Props = { params: Promise<{ slug: string }> };

function buildBrandFaqs(brandName: string): FaqItemDto[] {
  const { city, district, state } = BUSINESS_SETTINGS.address;
  return [
    {
      question: `Does ServiceDunia repair ${brandName} devices in ${city}?`,
      answer: `Yes. ServiceDunia inspects and services supported ${brandName} models locally at our service center in ${city}, ${district}, ${state}.`,
    },
    {
      question: `Is initial inspection free for ${brandName} hardware or storage checks?`,
      answer: `Yes. Initial diagnosis is free in ${city}, and you receive an itemized written estimate before any paid work begins.`,
    },
    {
      question: `How does part compatibility and data safety work for ${brandName} repairs?`,
      answer: `We confirm exact model numbers and part compatibility before ordering components, and hardware swaps leave your storage data untouched unless data recovery is requested.`,
    },
  ];
}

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
  let brand: Awaited<ReturnType<typeof getPublicBrandBySlug>>['data'] | null = null;
  try {
    brand = (await getPublicBrandBySlug(slug)).data;
  } catch (err) {
    if (isNotFoundError(err)) notFound();
    throw err;
  }
  if (!brand || brand.publicStatus !== CONTENT_STATUS.PUBLISHED) notFound();

  const [servicesRes, blogsRes, settings] = await Promise.all([
    getServices().catch(() => ({ data: [] })),
    getBlogs().catch(() => ({ data: [] })),
    getPublicSettings(),
  ]);

  const matchingServices = filterServicesByBrand(servicesRes.data || [], brand.slug);
  const needle = brand.name.toLowerCase();
  const taggedGuides = (blogsRes.data || []).filter(
    (b) => b.title.toLowerCase().includes(needle) || (b.tags || []).some((t) => t.toLowerCase().includes(brand.slug)),
  );
  const guides = (taggedGuides.length > 0 ? taggedGuides : blogsRes.data || []).slice(0, 4);
  const faqs = buildBrandFaqs(brand.name);
  const breadcrumbs = [{ label: 'Home', href: '/' }, { label: 'Services', href: '/services' }, { label: brand.name, href: `/brands/${brand.slug}` }];

  return (
    <>
      <JsonLdScript data={[buildBreadcrumbJsonLd(breadcrumbs), buildFaqJsonLd(faqs)]} />
      <BrandDetailView brand={brand} services={matchingServices} guides={guides} faqs={faqs} settings={settings} breadcrumbs={breadcrumbs} />
    </>
  );
}
