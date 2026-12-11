import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BUSINESS_SETTINGS, CONTENT_STATUS, type ServiceAreaDto } from '@servicedunia/contracts';
import { getBlogs, getCategories, getPublicBrands, getPublicSettings, getServices, type SiteSettings } from '@/lib/api';
import { buildBreadcrumbJsonLd, buildLocalBusinessJsonLd, buildPageMetadata } from '@/lib/seo';
import { LocationDetailView } from '@/components/public/LocationDetailView';
import { JsonLdScript } from '@/components/seo/JsonLdScript';

type Props = { params: Promise<{ slug: string }> };

function findPublishedArea(settings: SiteSettings, slug: string): ServiceAreaDto | null {
  const clean = slug.trim().toLowerCase();
  return (settings.serviceAreas || []).find((a) => a.slug === clean && a.status === CONTENT_STATUS.PUBLISHED) || null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const settings = await getPublicSettings();
  const area = findPublishedArea(settings, slug);
  if (!area) {
    return buildPageMetadata({ title: 'Location Not Found', description: 'Location page not found.', path: `/locations/${slug}`, noIndex: true });
  }
  const region = area.district || BUSINESS_SETTINGS.address.district;
  return buildPageMetadata({
    title: `Laptop & Computer Repair in ${area.name}, ${region} | ${BUSINESS_SETTINGS.brandName}`,
    description: `Independent laptop, MacBook, desktop repair & data recovery in ${area.name}, ${region}. Free diagnosis on WhatsApp.`,
    path: `/locations/${area.slug}`,
  });
}

export async function generateStaticParams() {
  const settings = await getPublicSettings();
  return (settings.serviceAreas || [])
    .filter((a) => a.status === CONTENT_STATUS.PUBLISHED)
    .map((a) => ({ slug: a.slug }));
}

export default async function LocationDetailPage({ params }: Props) {
  const { slug } = await params;
  const [settings, catRes, svcRes, brandRes, blogRes] = await Promise.all([
    getPublicSettings(),
    getCategories().catch(() => ({ data: [] })),
    getServices().catch(() => ({ data: [] })),
    getPublicBrands().catch(() => ({ data: [] })),
    getBlogs().catch(() => ({ data: [] })),
  ]);

  const area = findPublishedArea(settings, slug);
  if (!area) notFound();

  const visibleCategories = (catRes.data || []).filter((c) => c.navVisible !== false);
  const visibleBrands = (brandRes.data || []).filter((b) => b.publicStatus === CONTENT_STATUS.PUBLISHED);
  const breadcrumbs = [
    { label: 'Home', href: '/' },
    { label: area.name, href: `/locations/${area.slug}` },
  ];

  return (
    <>
      <JsonLdScript data={[buildLocalBusinessJsonLd(settings), buildBreadcrumbJsonLd(breadcrumbs)]} />
      <LocationDetailView
        area={area}
        categories={visibleCategories}
        services={svcRes.data || []}
        brands={visibleBrands}
        blogs={blogRes.data || []}
        settings={settings}
        breadcrumbs={breadcrumbs}
      />
    </>
  );
}
