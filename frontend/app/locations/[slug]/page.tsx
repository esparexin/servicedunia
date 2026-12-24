import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BUSINESS_SETTINGS, CONTENT_STATUS, type FaqItemDto, type ServiceAreaDto } from '@servicedunia/contracts';
import { getBlogs, getCategories, getPublicBrands, getPublicSettings, getPublicSettingsStrict, getServices, type SiteSettings } from '@/lib/api';
import { isNotFoundError } from '@/lib/public-cache';
import { buildBreadcrumbJsonLd, buildFaqJsonLd, buildLocalBusinessJsonLd, buildPageMetadata } from '@/lib/seo';
import { LocationDetailView } from '@/components/public/LocationDetailView';
import { JsonLdScript } from '@/components/seo/JsonLdScript';

export const revalidate = 300;
type Props = { params: Promise<{ slug: string }> };

function findPublishedArea(settings: SiteSettings, slug: string): ServiceAreaDto | null {
  const clean = slug.trim().toLowerCase();
  return (settings.serviceAreas || []).find((a) => a.slug === clean && a.status === CONTENT_STATUS.PUBLISHED) || null;
}

function buildLocationFaqs(city: string, district: string): FaqItemDto[] {
  return [
    {
      question: `Which repair services does ServiceDunia offer in ${city}?`,
      answer: `ServiceDunia provides laptop repair, Apple MacBook repair, desktop PC repair, and logical data recovery at our ${BUSINESS_SETTINGS.address.street} service center in ${city}, ${district}, Andhra Pradesh.`,
    },
    {
      question: `Is initial laptop and computer diagnosis free in ${city}?`,
      answer: `Yes. Standard bench inspection is free in ${city}, and you receive a clear written quote before any paid work starts.`,
    },
    {
      question: `What are ServiceDunia working hours in ${city}, ${district}?`,
      answer: `Our ${city} service center is open Monday to Saturday from 9 AM to 7 PM and closed on Sundays.`,
    },
  ];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  try {
    const area = findPublishedArea(await getPublicSettingsStrict(), slug);
    if (!area) {
      return buildPageMetadata({ title: 'Location Not Found', description: 'Location page not found.', path: `/locations/${slug}`, noIndex: true });
    }
    const region = area.district || BUSINESS_SETTINGS.address.district;
    return buildPageMetadata({
      title: `Laptop & Computer Repair in ${area.name}, ${region} | ${BUSINESS_SETTINGS.brandName}`,
      description: `Independent laptop, MacBook, desktop repair & data recovery in ${area.name}, ${region}. Free diagnosis on WhatsApp.`,
      path: `/locations/${area.slug}`,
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
  const settings = await getPublicSettingsStrict();
  const area = findPublishedArea(settings, slug);
  if (!area) notFound();

  const [catRes, svcRes, brandRes, blogRes] = await Promise.all([
    getCategories().catch(() => ({ data: [] })),
    getServices().catch(() => ({ data: [] })),
    getPublicBrands().catch(() => ({ data: [] })),
    getBlogs().catch(() => ({ data: [] })),
  ]);

  const faqs = buildLocationFaqs(area.name, area.district || BUSINESS_SETTINGS.address.district);
  const breadcrumbs = [{ label: 'Home', href: '/' }, { label: area.name, href: `/locations/${area.slug}` }];

  return (
    <>
      <JsonLdScript data={[buildLocalBusinessJsonLd(settings), buildBreadcrumbJsonLd(breadcrumbs), buildFaqJsonLd(faqs)]} />
      <LocationDetailView
        area={area}
        categories={(catRes.data || []).filter((c) => c.navVisible !== false)}
        services={svcRes.data || []}
        brands={(brandRes.data || []).filter((b) => b.publicStatus === CONTENT_STATUS.PUBLISHED)}
        blogs={blogRes.data || []}
        faqs={faqs}
        settings={settings}
        breadcrumbs={breadcrumbs}
      />
    </>
  );
}
