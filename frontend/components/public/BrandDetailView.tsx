import Link from 'next/link';
import { resolveBusinessSettings } from '@servicedunia/contracts';
import type { Blog, Brand, Service, SiteSettings } from '@/lib/api';
import { BreadcrumbNav } from '@/components/ui/Card';
import { ServiceCardGrid } from '@/components/public/ServiceCardGrid';
import { DiagnosisCtaBanner } from '@/components/public/DiagnosisCtaBanner';

const TYPE_LABELS: Record<string, string> = {
  LAPTOP: 'Laptop',
  DESKTOP: 'Desktop',
  MACBOOK: 'MacBook',
  MOTHERBOARD: 'Motherboard',
  STORAGE: 'Storage & Drives',
  MONITOR: 'Monitor',
};

export function BrandDetailView({
  brand,
  services,
  guides,
  settings,
  breadcrumbs,
}: {
  brand: Brand;
  services: Service[];
  guides: Blog[];
  settings: SiteSettings;
  breadcrumbs: Array<{ label: string; href: string }>;
}) {
  const biz = resolveBusinessSettings(settings);
  const families = brand.modelFamilies || [];
  const typeLabels = (brand.deviceTypes || []).map((t) => TYPE_LABELS[t] || t);
  const primaryArea = settings.serviceAreas?.find((a) => a.status === 'PUBLISHED' && a.isPrimary);

  return (
    <div className="section-pad max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
      <BreadcrumbNav items={breadcrumbs} />

      <header className="space-y-2 border-b border-[var(--brand-border)] pb-6">
        <h1 className="font-extrabold text-[var(--brand-text)]">
          {brand.name} Repair &amp; Diagnostics in {biz.address.city}
        </h1>
        <p className="text-sm sm:text-base text-[var(--brand-muted)] max-w-3xl">
          Independent {brand.name} inspection, parts replacement, and troubleshooting at {biz.brandName} in {biz.address.city}, {biz.address.district}.
          {typeLabels.length > 0 ? ` Supported device categories: ${typeLabels.join(', ')}.` : ''}
        </p>
        {primaryArea && (
          <p className="text-xs sm:text-sm text-[var(--brand-muted)]">
            Service centre coverage:{' '}
            <Link href={`/locations/${primaryArea.slug}`} className="font-semibold text-[var(--brand-primary)] hover:underline">
              {primaryArea.name}, {primaryArea.district} →
            </Link>
          </p>
        )}
      </header>

      {families.length > 0 && (
        <section aria-labelledby="brand-families-heading" className="space-y-3">
          <h2 id="brand-families-heading" className="font-bold text-[var(--brand-text)]">
            Supported {brand.name} Model Series
          </h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 text-sm">
            {families.map((fam) => (
              <li
                key={`${fam.deviceType}-${fam.name}`}
                className="px-3.5 py-2.5 rounded-lg bg-white border border-[var(--brand-border)] text-[var(--brand-text)] font-medium flex items-center justify-between gap-2"
              >
                <span>{fam.name}</span>
                <span className="text-xs text-[var(--brand-muted)]">{TYPE_LABELS[fam.deviceType] || fam.deviceType}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="brand-services-heading" className="space-y-4">
        <h2 id="brand-services-heading" className="font-bold text-[var(--brand-text)]">
          Available {brand.name} Services
        </h2>
        {services.length > 0 ? (
          <ServiceCardGrid services={services} />
        ) : (
          <p className="text-sm text-[var(--brand-muted)]">
            Contact our {biz.address.city} desk on WhatsApp or visit{' '}
            <Link href="/services" className="font-semibold text-[var(--brand-primary)] hover:underline">all repair services</Link> for compatible inspection options.
          </p>
        )}
      </section>

      {guides.length > 0 && (
        <section aria-labelledby="brand-guides-heading" className="border-t border-[var(--brand-border)] pt-6 space-y-2.5">
          <h2 id="brand-guides-heading" className="text-lg font-bold text-[var(--brand-text)]">
            Helpful Repair Guides
          </h2>
          <ul className="space-y-1.5 text-sm">
            {guides.map((guide) => (
              <li key={guide._id}>
                <Link href={`/blog/${guide.slug}`} className="font-semibold text-[var(--brand-primary)] hover:underline">
                  {guide.title} →
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <DiagnosisCtaBanner
        settings={settings}
        title={`Need ${brand.name} Service in ${biz.address.city}?`}
        subtitle="Share your device model and symptom on WhatsApp for a free initial diagnosis before paid work."
        whatsappMessage={`Hi ${biz.brandName}, I need assistance with my ${brand.name} device in ${biz.address.city}.`}
        contained
      />
    </div>
  );
}
