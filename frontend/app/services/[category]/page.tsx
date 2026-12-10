import type { Metadata } from 'next';
import Link from 'next/link';
import { BUSINESS_SETTINGS } from '@servicedunia/contracts';
import { getCategories, getCategoryBySlug, getPublicSettings, getServices } from '@/lib/api';
import { BreadcrumbNav } from '@/components/ui/Card';
import { ServiceCardGrid } from '@/components/public/ServiceCardGrid';
import { DiagnosisCtaBanner } from '@/components/public/DiagnosisCtaBanner';

type Props = { params: Promise<{ category: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  try {
    const res = await getCategoryBySlug(category);
    const cat = res.data;
    return {
      title: `${cat.name} in ${BUSINESS_SETTINGS.address.city}`,
      description: `${cat.description} Free diagnosis at ${BUSINESS_SETTINGS.brandName}.`,
    };
  } catch {
    return { title: 'Service Category' };
  }
}

export async function generateStaticParams() {
  try {
    const res = await getCategories();
    return res.data.map((c) => ({ category: c.slug }));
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
    const catRes = await getCategoryBySlug(category);
    cat = catRes.data;
    const svcsRes = await getServices(`category=${cat._id}`);
    services = svcsRes.data;
  } catch {
    // Graceful empty state below
  }

  if (!cat) {
    return (
      <div className="section-pad text-center text-slate-600 px-4">
        <h1 className="text-2xl font-bold text-blue-900">Category not found</h1>
        <Link href="/services" className="text-orange-700 font-bold mt-4 inline-block hover:underline">
          ← Back to Services
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 section-pad space-y-8">
      <BreadcrumbNav
        items={[
          { label: 'Home', href: '/' },
          { label: 'Services', href: '/services' },
          { label: cat.name },
        ]}
      />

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
