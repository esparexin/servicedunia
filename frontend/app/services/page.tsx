import type { Metadata } from 'next';
import Link from 'next/link';
import { resolveBusinessSettings } from '@servicedunia/contracts';
import { getCategories, getPublicSettings } from '@/lib/api';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';
import { BreadcrumbNav } from '@/components/ui/Card';
import { DiagnosisCtaBanner } from '@/components/public/DiagnosisCtaBanner';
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
  try {
    categories = (await getCategories()).data.filter((cat) => cat.navVisible !== false);
  } catch { /* empty fallback */ }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 section-pad space-y-6">
      <JsonLdScript data={buildBreadcrumbJsonLd(breadcrumbs)} />
      <BreadcrumbNav items={breadcrumbs} />
      <div className="section-heading max-w-2xl">
        <h1 className="font-extrabold mb-2 text-[var(--brand-text)]">Our <span className="text-gradient">Services</span></h1>
        <p className="text-[var(--brand-muted)] text-sm sm:text-base">
          Laptop repair, desktop services, chip-level diagnostics, data recovery, and IT solutions in {biz.address.city}, {biz.address.district}.
        </p>
      </div>
      {categories.length === 0 ? (
        <p className="text-center text-[var(--brand-muted)] py-8 text-sm">No service categories published yet.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {categories.map((cat) => (
            <Link key={cat._id} href={`/services/${cat.slug}`} className="card-glow group border border-[var(--brand-border)] rounded-xl p-5 flex flex-col gap-2">
              <h2 className="text-lg sm:text-xl font-bold text-[var(--brand-text)] group-hover:text-[var(--brand-primary)] transition-colors leading-tight">{cat.name}</h2>
              <p className="text-[var(--brand-muted)] text-sm leading-relaxed line-clamp-2">{cat.description}</p>
              <span className="text-[var(--brand-primary)] text-sm font-semibold mt-auto pt-1 group-hover:underline">Explore services →</span>
            </Link>
          ))}
        </div>
      )}
      <DiagnosisCtaBanner settings={settings} contained />
    </div>
  );
}
