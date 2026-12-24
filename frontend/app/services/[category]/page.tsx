import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BUSINESS_SETTINGS } from '@servicedunia/contracts';
import { getCategories, getCategoryBySlug, getPublicBrands, getPublicSettings, getServices } from '@/lib/api';
import { isNotFoundError } from '@/lib/public-cache';
import { buildBreadcrumbJsonLd, buildFaqJsonLd, buildPageMetadata } from '@/lib/seo';
import { getPublishedLaptopBrands } from '@/lib/laptopCatalogue';
import { BreadcrumbNav } from '@/components/ui/Card';
import { LaptopCatalogueView } from '@/components/public/LaptopCatalogueView';
import { ServiceCardGrid } from '@/components/public/ServiceCardGrid';
import { FaqSection } from '@/components/public/FaqSection';
import { DiagnosisCtaBanner } from '@/components/public/DiagnosisCtaBanner';
import { JsonLdScript } from '@/components/seo/JsonLdScript';

export const revalidate = 300;
type Props = { params: Promise<{ category: string }>; searchParams?: Promise<{ brand?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  try {
    const cat = (await getCategoryBySlug(category)).data;
    const isHidden = cat.status ? cat.status !== 'PUBLISHED' : (cat.isActive === false || cat.isArchived === true);
    return buildPageMetadata({
      title: cat.seo?.metaTitle || `${cat.name} in ${BUSINESS_SETTINGS.address.city}`,
      description: cat.seo?.metaDescription || `${cat.description} Free diagnosis at ${BUSINESS_SETTINGS.brandName}.`,
      path: `/services/${category}`,
      canonicalUrl: cat.seo?.canonicalUrl,
      noIndex: isHidden,
    });
  } catch (err) {
    if (isNotFoundError(err)) {
      return buildPageMetadata({ title: 'Category Not Found', description: 'Service category not found.', path: `/services/${category}`, noIndex: true });
    }
    return buildPageMetadata({ title: `${category.replace(/-/g, ' ')} — ${BUSINESS_SETTINGS.address.city}`, description: `Repair services in ${BUSINESS_SETTINGS.address.city}, ${BUSINESS_SETTINGS.address.district}.`, path: `/services/${category}` });
  }
}

export async function generateStaticParams() {
  try {
    return (await getCategories()).data.map((c) => ({ category: c.slug }));
  } catch {
    return [];
  }
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { category } = await params;
  const { brand: rawBrand } = (searchParams ? await searchParams : {}) || {};
  const settings = await getPublicSettings();
  let cat: Awaited<ReturnType<typeof getCategoryBySlug>>['data'] | null = null;
  let services: Awaited<ReturnType<typeof getServices>>['data'] = [];
  let laptopBrands: ReturnType<typeof getPublishedLaptopBrands> = [];

  try {
    cat = (await getCategoryBySlug(category)).data;
  } catch (err) {
    if (isNotFoundError(err)) notFound();
    throw err;
  }
  const isPublishedCat = cat && (cat.status ? cat.status === 'PUBLISHED' : (cat.isActive === true && cat.isArchived !== true));
  if (!cat || !isPublishedCat) notFound();

  const [svcRes, brandRes] = await Promise.all([
    getServices(`category=${cat._id}`).catch(() => ({ data: [] })),
    category === 'laptop-repair' ? getPublicBrands('LAPTOP').catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
  ]);
  services = svcRes.data;
  laptopBrands = getPublishedLaptopBrands(brandRes.data || []);

  const normalizedBrandSlug = typeof rawBrand === 'string' ? rawBrand.trim().toLowerCase() : '';
  const selectedBrand = laptopBrands.find((b) => b.slug === normalizedBrandSlug);
  const breadcrumbs = [
    { label: 'Home', href: '/' },
    { label: 'Services', href: '/services' },
    { label: cat.name, href: `/services/${category}` },
    ...(selectedBrand ? [{ label: selectedBrand.name }] : []),
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 section-pad space-y-6">
      <JsonLdScript data={[buildBreadcrumbJsonLd(breadcrumbs), buildFaqJsonLd(cat.faqItems)]} />
      <BreadcrumbNav items={breadcrumbs} />
      <div className="section-heading max-w-2xl">
        <h1 className="font-extrabold mb-2 text-[var(--brand-text)]">
          {selectedBrand ? `${selectedBrand.name} ${cat.name}` : cat.name}
        </h1>
        <p className="text-[var(--brand-muted)] text-sm sm:text-base">{cat.description}</p>
      </div>
      {category === 'laptop-repair' ? (
        <LaptopCatalogueView services={services} brands={laptopBrands} selectedBrandSlug={selectedBrand?.slug} />
      ) : (
        <ServiceCardGrid services={services} fallbackCategorySlug={category} />
      )}
      <FaqSection items={cat.faqItems} />
      <DiagnosisCtaBanner settings={settings} contained />
    </div>
  );
}
