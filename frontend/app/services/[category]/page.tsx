import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BUSINESS_SETTINGS } from '@servicedunia/contracts';
import { getBlogs, getCategories, getCategoryBySlug, getPublicSettings } from '@/lib/api';
import { isNotFoundError } from '@/lib/public-cache';
import { matchDivisionGuides } from '@/lib/relatedServices';
import { buildBreadcrumbJsonLd, buildFaqJsonLd, buildPageMetadata } from '@/lib/seo';
import { DIVISION_CATALOGUES, loadCategoryCatalogueData } from '@/lib/categoryCatalogue';
import { getPublishedLaptopBrands } from '@/lib/laptopCatalogue';
import { BreadcrumbNav } from '@/components/ui/Card';
import { StateBanner } from '@/components/ui/StateBanner';
import { DivisionCatalogueView } from '@/components/public/DivisionCatalogueView';
import { LaptopCatalogueClient } from '@/components/public/LaptopCatalogueClient';
import { LaptopCatalogueView } from '@/components/public/LaptopCatalogueView';
import { RelatedGuidesSection } from '@/components/public/RelatedGuidesSection';
import { ServiceCardGrid } from '@/components/public/ServiceCardGrid';
import { FaqSection } from '@/components/public/FaqSection';
import { DiagnosisCtaBanner } from '@/components/public/DiagnosisCtaBanner';
import { JsonLdScript } from '@/components/seo/JsonLdScript';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ category: string }> };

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
    if (isNotFoundError(err)) return buildPageMetadata({ title: 'Category Not Found', description: 'Service category not found.', path: `/services/${category}`, noIndex: true });
    return buildPageMetadata({
      title: `${category.replace(/-/g, ' ')} — ${BUSINESS_SETTINGS.address.city}`,
      description: `Repair services in ${BUSINESS_SETTINGS.address.city}, ${BUSINESS_SETTINGS.address.district}.`,
      path: `/services/${category}`,
    });
  }
}

export async function generateStaticParams() {
  try { return (await getCategories()).data.map((c) => ({ category: c.slug })); } catch { return []; }
}

export default async function CategoryPage({ params }: Props) {
  const { category } = await params;
  const settingsPromise = getPublicSettings();
  const blogsPromise = getBlogs().catch(() => ({ data: [] }));
  let data: Awaited<ReturnType<typeof loadCategoryCatalogueData>> = null;
  try { data = await loadCategoryCatalogueData(category); } catch (err) { if (isNotFoundError(err)) notFound(); throw err; }
  if (!data) notFound();

  const [settings, blogsRes] = await Promise.all([settingsPromise, blogsPromise]);
  const { cat, services, publishedBrands, servicesUnavailable } = data;
  const divisionGuides = matchDivisionGuides(blogsRes.data || [], category, 4);
  const laptopBrands = getPublishedLaptopBrands(publishedBrands);
  const divisionConfig = DIVISION_CATALOGUES[category];
  const breadcrumbs = [
    { label: 'Home', href: '/' },
    { label: 'Services', href: '/services' },
    { label: cat.name, href: `/services/${category}` },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 section-pad space-y-6">
      <JsonLdScript data={[buildBreadcrumbJsonLd(breadcrumbs), buildFaqJsonLd(cat.faqItems)]} />
      <BreadcrumbNav items={breadcrumbs} />
      <div className="section-heading max-w-2xl">
        <h1 className="font-extrabold mb-2 text-[var(--brand-text)]">{cat.name}</h1>
        <p className="text-[var(--brand-muted)] text-sm sm:text-base">{cat.description}</p>
      </div>
      {servicesUnavailable && services.length === 0 && (
        <StateBanner tone="warning" message="Service list is temporarily refreshing. Contact us on WhatsApp for instant help." submessage="సర్వీసుల వివరాలు తాత్కాలికంగా లోడ్ అవ్వడం లేదు. సహాయం కోసం WhatsApp లో మెసేజ్ చేయండి." />
      )}
      {category === 'laptop-repair' ? (
        <Suspense fallback={<LaptopCatalogueView services={services} brands={laptopBrands} />}>
          <LaptopCatalogueClient services={services} brands={laptopBrands} />
        </Suspense>
      ) : divisionConfig ? (
        <DivisionCatalogueView categorySlug={category} config={divisionConfig} services={services} brands={publishedBrands} />
      ) : (
        <ServiceCardGrid services={services} fallbackCategorySlug={category} />
      )}
      <RelatedGuidesSection guides={divisionGuides} title={`${cat.name} Guides`} headingId={`${category}-guides-heading`} />
      <FaqSection items={cat.faqItems} />
      <DiagnosisCtaBanner settings={settings} contained />
    </div>
  );
}
