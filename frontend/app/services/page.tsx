import type { Metadata } from 'next';
import { unstable_noStore as noStore } from 'next/cache';
import { resolveBusinessSettings } from '@servicedunia/contracts';
import { getCategories, getPublicSettings, tryFetchPublicList } from '@/lib/api';
import { isBuildPhase } from '@/lib/public-cache';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';
import { BreadcrumbNav } from '@/components/ui/Card';
import { CategoryCardGrid } from '@/components/public/CategoryCardGrid';
import { DiagnosisCtaBanner } from '@/components/public/DiagnosisCtaBanner';
import { JsonLdScript } from '@/components/seo/JsonLdScript';

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  title: 'All Repair Services — Macherla, Palnadu',
  description: 'Browse laptop repair, desktop repair, MacBook repair, and data recovery services in Macherla, Palnadu.',
  path: '/services',
});

export default async function ServicesPage() {
  const settings = await getPublicSettings();
  const biz = resolveBusinessSettings(settings);
  const breadcrumbs = [{ label: 'Home', href: '/' }, { label: 'Services', href: '/services' }];
  const { data, unavailable } = await tryFetchPublicList(getCategories);
  if (unavailable && !isBuildPhase()) noStore();
  const categories = data.filter((cat) => cat.navVisible !== false);
  const emptyMessage = unavailable
    ? 'Service catalogue is refreshing. Message us on WhatsApp for instant support.'
    : 'No service categories published yet.';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 section-pad space-y-6">
      <JsonLdScript data={buildBreadcrumbJsonLd(breadcrumbs)} />
      <BreadcrumbNav items={breadcrumbs} />
      <div className="section-heading max-w-2xl">
        <h1 className="font-extrabold mb-2 text-[var(--brand-text)]">Our <span className="text-gradient">Services</span></h1>
        <p className="text-[var(--brand-muted)] text-sm sm:text-base">
          Laptop repair, MacBook repair, desktop servicing, and data recovery in {biz.address.city}, {biz.address.district}.
        </p>
      </div>
      <CategoryCardGrid categories={categories} headingLevel="h2" emptyMessage={emptyMessage} unavailable={unavailable} />
      <DiagnosisCtaBanner settings={settings} contained />
    </div>
  );
}
