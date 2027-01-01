import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { BUSINESS_SETTINGS, CONTENT_STATUS } from '@servicedunia/contracts';
import { getBlogs, getCategories, getPublicBrands, getPublicSettings, getPublicSettingsStrict, getServices, tryFetchPublicList } from '@/lib/api';
import { findPublishedArea, buildLocationFaqs } from '@/lib/locationHelpers';
import { matchLocationGuides } from '@/lib/relatedServices';
import { pickPrimaryImageUrl } from '@/lib/media';
import { isNotFoundError } from '@/lib/public-cache';
import { buildBreadcrumbJsonLd, buildCollectionJsonLd, buildFaqJsonLd, buildPageMetadata } from '@/lib/seo';
import { LocationDetailView } from '@/components/public/LocationDetailView';
import { JsonLdScript } from '@/components/seo/JsonLdScript';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  try {
    const settings = await getPublicSettingsStrict();
    const { area } = findPublishedArea(settings, slug);
    if (!area) {
      return buildPageMetadata({ title: 'Location Not Found', description: 'Location page not found.', path: `/locations/${slug}`, noIndex: true });
    }
    const region = area.district || BUSINESS_SETTINGS.address.district;
    return buildPageMetadata({
      title: area.isPrimary
        ? `Laptop & Computer Repair in ${area.name}, ${region}`
        : `Laptop & PC Repair for ${area.name} at ${BUSINESS_SETTINGS.address.city}`,
      description: area.isPrimary
        ? `Independent laptop, MacBook, desktop repair, motherboard diagnostics & data recovery in ${area.name}, ${region}—out-of-warranty quotes before work.`
        : `Independent laptop, MacBook, desktop repair & data recovery for ${area.name}, ${region} customers at ServiceDunia ${BUSINESS_SETTINGS.address.city}.`,
      path: `/locations/${area.slug}`,
      ogImage: pickPrimaryImageUrl(settings.centerGallery) || pickPrimaryImageUrl(settings.heroGallery),
    });
  } catch (err) {
    if (isNotFoundError(err)) {
      return buildPageMetadata({ title: 'Location Not Found', description: 'Location page not found.', path: `/locations/${slug}`, noIndex: true });
    }
    return buildPageMetadata({ title: `Laptop & Computer Repair in ${slug.replace(/-/g, ' ')}`, description: `Repair service in ${BUSINESS_SETTINGS.address.district}.`, path: `/locations/${slug}` });
  }
}

export async function generateStaticParams() {
  const settings = await getPublicSettings();
  return (settings.serviceAreas || []).filter((a) => a.status === CONTENT_STATUS.PUBLISHED).map((a) => ({ slug: a.slug }));
}

export default async function LocationDetailPage({ params }: Props) {
  const { slug } = await params;
  const [settings, catRes, svcRes, brandRes, blogRes] = await Promise.all([
    getPublicSettingsStrict(),
    tryFetchPublicList(getCategories),
    tryFetchPublicList(getServices),
    tryFetchPublicList(getPublicBrands),
    tryFetchPublicList(getBlogs),
  ]);
  const { area, matchedAlias } = findPublishedArea(settings, slug);
  if (!area) notFound();
  if (matchedAlias) permanentRedirect(`/locations/${area.slug}`);
  const sectionsUnavailable = catRes.unavailable || svcRes.unavailable || brandRes.unavailable || blogRes.unavailable;

  const faqs = buildLocationFaqs(area);
  const breadcrumbs = [{ label: 'Home', href: '/' }, { label: area.name, href: `/locations/${area.slug}` }];
  const region = area.district || BUSINESS_SETTINGS.address.district;
  const locationPageLd = buildCollectionJsonLd({
    name: `Laptop & Computer Repair in ${area.name}, ${region}`,
    description: area.geoNote || `Independent laptop, MacBook, desktop repair & data recovery for ${area.name} at ServiceDunia ${BUSINESS_SETTINGS.address.city}.`,
    path: `/locations/${area.slug}`,
    settings,
    type: 'WebPage',
  });

  return (
    <>
      <JsonLdScript data={[locationPageLd, buildBreadcrumbJsonLd(breadcrumbs), buildFaqJsonLd(faqs)]} />
      <LocationDetailView
        area={area}
        categories={(catRes.data || []).filter((c) => c.navVisible !== false)}
        services={svcRes.data || []}
        brands={(brandRes.data || []).filter((b) => b.publicStatus === CONTENT_STATUS.PUBLISHED)}
        blogs={matchLocationGuides(blogRes.data || [], 4)}
        faqs={faqs}
        settings={settings}
        breadcrumbs={breadcrumbs}
        sectionsUnavailable={sectionsUnavailable}
      />
    </>
  );
}
