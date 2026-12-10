import type { Metadata } from 'next';
import Link from 'next/link';
import { resolveBusinessSettings } from '@servicedunia/contracts';
import { getCategories, getPublicSettings } from '@/lib/api';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';
import { BreadcrumbNav } from '@/components/ui/Card';
import { DiagnosisCtaBanner } from '@/components/public/DiagnosisCtaBanner';
import { ServiceSearchClient } from '@/components/public/ServiceSearchClient';
import { JsonLdScript } from '@/components/seo/JsonLdScript';

export const metadata: Metadata = buildPageMetadata({
  title: 'All Repair & IT Services — Macherla, Palnadu',
  description: 'Browse laptop repair, desktop repair, chip-level repair, data recovery, and IT services in Macherla, Palnadu.',
  path: '/services',
});

export default async function ServicesPage() {
  const settings = await getPublicSettings();
  const biz = resolveBusinessSettings(settings);
  const breadcrumbs = [{ label: 'Home', href: '/' }, { label: 'Services', href: '/services' }];
  let categories: Awaited<ReturnType<typeof getCategories>>['data'] = [];
  try { categories = (await getCategories()).data; } catch { /* empty fallback */ }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 section-pad space-y-8">
      <JsonLdScript data={buildBreadcrumbJsonLd(breadcrumbs)} />
      <BreadcrumbNav items={breadcrumbs} />
      <div className="text-center section-heading">
        <h1 className="font-extrabold mb-2">Our <span className="text-gradient">Services</span></h1>
        <p className="text-slate-600 text-sm sm:text-base max-w-xl mx-auto">
          Laptop repair, desktop services, chip-level diagnostics, data recovery, and IT solutions in {biz.address.city}, {biz.address.district}.
        </p>
      </div>
      <ServiceSearchClient />
      {categories.length === 0 ? (
        <p className="text-center text-slate-600 py-8 text-sm">No service categories published yet.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {categories.map((cat) => (
            <Link key={cat._id} href={`/services/${cat.slug}`} className="card-glow group border border-blue-100 rounded-2xl p-5 sm:p-6 flex flex-col gap-2.5 hover:border-orange-200">
              <div aria-hidden="true" className="text-3xl sm:text-4xl">{cat.icon || '🔧'}</div>
              <h2 className="text-lg sm:text-xl font-bold text-blue-900 group-hover:text-orange-600 transition-colors leading-tight">{cat.name}</h2>
              <p className="text-slate-600 text-sm leading-relaxed line-clamp-2">{cat.description}</p>
              <span className="text-orange-700 text-sm font-bold mt-auto">Explore Services →</span>
            </Link>
          ))}
        </div>
      )}
      <DiagnosisCtaBanner settings={settings} contained />
    </div>
  );
}
