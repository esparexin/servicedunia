import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BUSINESS_SETTINGS } from '@servicedunia/contracts';
import { getCategories, getCategoryBySlug, getPublicSettings, getServices } from '@/lib/api';
import { buildBreadcrumbJsonLd, buildFaqJsonLd, buildPageMetadata } from '@/lib/seo';
import { BreadcrumbNav } from '@/components/ui/Card';
import { ServiceCardGrid } from '@/components/public/ServiceCardGrid';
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 section-pad space-y-8">
      <JsonLdScript data={[buildBreadcrumbJsonLd(breadcrumbs), buildFaqJsonLd(cat.faqItems)]} />
      <BreadcrumbNav items={breadcrumbs} />
      <div className="text-center section-heading">
        <div aria-hidden="true" className="text-4xl sm:text-5xl mb-2">{cat.icon || '🔧'}</div>
        <h1 className="font-extrabold mb-2 text-blue-900">{cat.name}</h1>
        <p className="text-slate-600 text-sm sm:text-base max-w-xl mx-auto">{cat.description}</p>
      </div>
      <ServiceCardGrid services={services} fallbackCategorySlug={category} />
      <DiagnosisCtaBanner settings={settings} contained />
    </div>
  );
}
