import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BUSINESS_SETTINGS } from '@servicedunia/contracts';
import { getCategories, getCategoryBySlug, getPublicSettings, getServices } from '@/lib/api';
import { buildBreadcrumbJsonLd, buildFaqJsonLd, buildPageMetadata } from '@/lib/seo';
import { BreadcrumbNav } from '@/components/ui/Card';
import { ServiceCardGrid } from '@/components/public/ServiceCardGrid';
import { FaqSection } from '@/components/public/FaqSection';
import { DiagnosisCtaBanner } from '@/components/public/DiagnosisCtaBanner';
import { JsonLdScript } from '@/components/seo/JsonLdScript';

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
  } catch {
    return buildPageMetadata({ title: 'Category Not Found', description: 'Service category not found.', path: `/services/${category}`, noIndex: true });
  }
}

export async function generateStaticParams() {
  try {
    return (await getCategories()).data.map((c) => ({ category: c.slug }));
  } catch {
    return [];
  }
}

export default async function CategoryPage({ params }: Props) {
  const { category } = await params;
  const settings = await getPublicSettings();
  let cat: Awaited<ReturnType<typeof getCategoryBySlug>>['data'] | null = null;
  let services: Awaited<ReturnType<typeof getServices>>['data'] = [];

  try {
    cat = (await getCategoryBySlug(category)).data;
    services = (await getServices(`category=${cat._id}`)).data;
  } catch {
    notFound();
  }
  const isPublishedCat = cat && (cat.status ? cat.status === 'PUBLISHED' : (cat.isActive === true && cat.isArchived !== true));
  if (!cat || !isPublishedCat) notFound();

  const breadcrumbs = [{ label: 'Home', href: '/' }, { label: 'Services', href: '/services' }, { label: cat.name, href: `/services/${category}` }];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 section-pad space-y-6">
      <JsonLdScript data={[buildBreadcrumbJsonLd(breadcrumbs), buildFaqJsonLd(cat.faqItems)]} />
      <BreadcrumbNav items={breadcrumbs} />
      <div className="section-heading max-w-2xl">
        <h1 className="font-extrabold mb-2 text-[var(--brand-text)]">{cat.name}</h1>
        <p className="text-[var(--brand-muted)] text-sm sm:text-base">{cat.description}</p>
      </div>
      <ServiceCardGrid services={services} fallbackCategorySlug={category} />
      <FaqSection items={cat.faqItems} />
      <DiagnosisCtaBanner settings={settings} contained />
    </div>
  );
}
