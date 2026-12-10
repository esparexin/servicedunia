import type { Metadata } from 'next';
import Link from 'next/link';
import { BUSINESS_SETTINGS } from '@servicedunia/contracts';
import { getPublicSettings, getServiceBySlug, getServices } from '@/lib/api';
import { ServiceDetailView } from '@/components/public/ServiceDetailView';

type Props = { params: Promise<{ category: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  try {
    const res = await getServiceBySlug(slug);
    const svc = res.data;
    return {
      title: svc.seoTitle || svc.title,
      description: svc.seoDescription || svc.shortDescription,
    };
  } catch {
    return { title: 'Service' };
  }
}

export async function generateStaticParams() {
  try {
    const res = await getServices();
    return res.data.map((s) => {
      const cat = typeof s.category === 'object' ? s.category : { slug: 'services' };
      return { category: cat.slug, slug: s.slug };
    });
  } catch {
    return [];
  }
}

export default async function ServiceDetailPage({ params }: Props) {
  const { category, slug } = await params;
  const settings = await getPublicSettings();
  let service: Awaited<ReturnType<typeof getServiceBySlug>>['data'] | null = null;

  try {
    const res = await getServiceBySlug(slug);
    service = res.data;
  } catch {
    // Render not-found view below
  }

  if (!service) {
    return (
      <div className="section-pad text-center text-slate-600 px-4">
        <h1 className="text-2xl font-bold text-blue-900">Service not found</h1>
        <Link href="/services" className="text-orange-700 font-bold mt-4 inline-block hover:underline">
          ← Back to Services
        </Link>
      </div>
    );
  }

  const serviceSchema = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: service.title,
    description: service.shortDescription,
    provider: {
      '@type': 'LocalBusiness',
      name: BUSINESS_SETTINGS.brandName,
      telephone: BUSINESS_SETTINGS.phoneDisplay,
      address: {
        '@type': 'PostalAddress',
        addressLocality: BUSINESS_SETTINGS.address.city,
        addressRegion: BUSINESS_SETTINGS.address.state,
      },
    },
    areaServed: `${BUSINESS_SETTINGS.address.city}, ${BUSINESS_SETTINGS.address.district}`,
    offers: service.price ? { '@type': 'Offer', price: service.price, priceCurrency: 'INR' } : undefined,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceSchema) }} />
      <ServiceDetailView service={service} categorySlug={category} settings={settings} />
    </>
  );
}
