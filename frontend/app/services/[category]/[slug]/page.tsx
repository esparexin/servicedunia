import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BUSINESS_SETTINGS } from '@servicedunia/contracts';
import { getBlogs, getPublicSettings, getServiceBySlug, getServices } from '@/lib/api';
import { pickPrimaryImageUrl } from '@/lib/media';
import { isNotFoundError } from '@/lib/public-cache';
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildPageMetadata,
  buildServiceJsonLd,
  matchRelatedGuides,
} from '@/lib/seo';
import { ServiceDetailView } from '@/components/public/ServiceDetailView';
import { JsonLdScript } from '@/components/seo/JsonLdScript';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ category: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category, slug } = await params;
  try {
    const svc = (await getServiceBySlug(slug)).data;
    const isHidden = svc.status ? svc.status !== 'PUBLISHED' : (svc.isActive === false || svc.isArchived === true);
    return buildPageMetadata({
      title: svc.seoTitle || svc.seo?.metaTitle || svc.title,
      description: svc.seoDescription || svc.seo?.metaDescription || svc.shortDescription || svc.title,
      path: `/services/${category}/${slug}`,
      canonicalUrl: svc.seo?.canonicalUrl,
      ogImage: pickPrimaryImageUrl(svc.images, svc.image?.secure_url),
      noIndex: isHidden,
    });
  } catch (err) {
    if (isNotFoundError(err)) {
      return buildPageMetadata({ title: 'Service Not Found', description: 'Service not found.', path: `/services/${category}/${slug}`, noIndex: true });
    }
    return buildPageMetadata({ title: `${slug.replace(/-/g, ' ')}`, description: `Repair service in ${BUSINESS_SETTINGS.address.city}.`, path: `/services/${category}/${slug}` });
  }
}

export async function generateStaticParams() {
  try {
    return (await getServices()).data.map((s) => ({
      category: typeof s.category === 'object' ? s.category.slug : 'services',
      slug: s.slug,
    }));
  } catch {
    return [];
  }
}

export default async function ServiceDetailPage({ params }: Props) {
  const { category, slug } = await params;
  const settingsPromise = getPublicSettings();
  const blogsPromise = getBlogs().catch(() => ({ data: [] }));
  let service: Awaited<ReturnType<typeof getServiceBySlug>>['data'] | null = null;
  try {
    service = (await getServiceBySlug(slug)).data;
  } catch (err) {
    if (isNotFoundError(err)) notFound();
    throw err;
  }
  const [settings, blogsRes] = await Promise.all([settingsPromise, blogsPromise]);
  if (!service) notFound();
  const relatedGuides = matchRelatedGuides(blogsRes.data || [], service, category);
  const cat = service && typeof service.category === 'object' ? service.category : null;
  const isSvcPublished = service && (service.status ? service.status === 'PUBLISHED' : (service.isActive === true && !service.isArchived));
  const isCatPublished = cat && (cat.status ? cat.status === 'PUBLISHED' : true);
  if (!service || !isSvcPublished || !cat || !isCatPublished || cat.slug !== category) {
    notFound();
  }
  const breadcrumbs = [
    { label: 'Home', href: '/' },
    { label: 'Services', href: '/services' },
    { label: cat?.name || 'Category', href: `/services/${category}` },
    { label: service.title, href: `/services/${category}/${slug}` },
  ];

  return (
    <>
      <JsonLdScript data={[buildServiceJsonLd(service, category, settings), buildBreadcrumbJsonLd(breadcrumbs), buildFaqJsonLd(service.faqItems)]} />
      <ServiceDetailView service={service} categorySlug={category} settings={settings} relatedGuides={relatedGuides} />
    </>
  );
}
