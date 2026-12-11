import Link from 'next/link';
import { ANALYTICS_EVENTS, resolveBusinessSettings, type FaqItemDto } from '@servicedunia/contracts';
import type { Blog, Brand, Service, SiteSettings } from '@/lib/api';
import { TrackedActionLink } from '@/components/analytics/TrackedActionLink';
import { BreadcrumbNav } from '@/components/ui/Card';
import { ServiceCardGrid } from '@/components/public/ServiceCardGrid';
import { ServiceProcessTimeline } from '@/components/public/ServiceProcessTimeline';
import { FaqSection } from '@/components/public/FaqSection';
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
  faqs,
  settings,
  breadcrumbs,
}: {
  brand: Brand;
  services: Service[];
  guides: Blog[];
  faqs: FaqItemDto[];
  settings: SiteSettings;
  breadcrumbs: Array<{ label: string; href: string }>;
}) {
  const biz = resolveBusinessSettings(settings);
  const families = brand.modelFamilies || [];
  const typeLabels = (brand.deviceTypes || []).map((t) => TYPE_LABELS[t] || t);
  const primaryArea = settings.serviceAreas?.find((a) => a.status === 'PUBLISHED' && a.isPrimary);

  return (
    <div className="section-pad max-w-6xl mx-auto px-4 sm:px-6 space-y-6 sm:space-y-8">
      <BreadcrumbNav items={breadcrumbs} />

      <section className="bg-white border border-[var(--brand-border)] rounded-2xl p-5 sm:p-7 space-y-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand-green)]">
          {typeLabels.length > 0 ? typeLabels.join(' · ') : 'Supported Brand'} · {biz.address.city}
        </p>
        <h1 className="font-extrabold text-[var(--brand-text)]">
          {brand.name} Repair &amp; Diagnostics in {biz.address.city}
        </h1>
        <p className="text-sm sm:text-base text-[var(--brand-muted)] max-w-3xl leading-relaxed">
          Independent {brand.name} inspection, parts replacement, and troubleshooting at {biz.brandName} in {biz.address.city}, {biz.address.district}, {biz.address.state}.
        </p>
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
          <TrackedActionLink
            eventName={ANALYTICS_EVENTS.WHATSAPP_DIAGNOSIS_CLICK}
            placement="brand_hero"
            targetType="whatsapp"
            href={biz.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] w-full sm:w-auto bg-[var(--brand-green)] hover:bg-[var(--brand-green-hover)] text-white px-5 py-2.5 rounded-lg font-semibold transition-colors text-sm sm:text-base inline-flex items-center justify-center"
          >
            WhatsApp Free Diagnosis
          </TrackedActionLink>
          <span className="hidden sm:inline text-xs sm:text-sm font-medium text-[var(--brand-muted)]">Quick response</span>
        </div>
        {primaryArea && (
          <p className="text-xs sm:text-sm text-[var(--brand-muted)]">
            Local workshop:{' '}
            <Link href={`/locations/${primaryArea.slug}`} className="font-semibold text-[var(--brand-primary)] hover:underline">
              {primaryArea.name}, {primaryArea.district} →
            </Link>
          </p>
        )}
      </section>

      {families.length > 0 && (
        <section aria-labelledby="brand-families-heading" className="bg-white border border-[var(--brand-border)] rounded-xl p-5 sm:p-6 space-y-3">
          <h2 id="brand-families-heading" className="font-bold text-[var(--brand-text)]">Supported {brand.name} Model Series</h2>
          <ul className="grid grid-cols-2 md:grid-cols-3 gap-2.5 text-xs sm:text-sm">
            {families.map((fam) => (
              <li
                key={`${fam.deviceType}-${fam.name}`}
                className="px-3 py-2.5 rounded-lg bg-[var(--brand-bg)] border border-[var(--brand-border)] text-[var(--brand-text)] font-medium flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 min-w-0"
              >
                <span className="font-semibold break-words">{fam.name}</span>
                <span className="text-xs text-[var(--brand-muted)]">{TYPE_LABELS[fam.deviceType] || fam.deviceType}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="brand-services-heading" className="space-y-4">
        <h2 id="brand-services-heading" className="font-bold text-[var(--brand-text)]">Available {brand.name} Services</h2>
        {services.length > 0 ? (
          <ServiceCardGrid services={services} />
        ) : (
          <p className="bg-white border border-[var(--brand-border)] rounded-xl p-5 text-sm text-[var(--brand-muted)]">
            Message our {biz.address.city} desk on WhatsApp or visit{' '}
            <Link href="/services" className="font-semibold text-[var(--brand-primary)] hover:underline">all repair services</Link> for compatible inspection options.
          </p>
        )}
      </section>

      <ServiceProcessTimeline />

      {guides.length > 0 && (
        <section aria-labelledby="brand-guides-heading" className="bg-white border border-[var(--brand-border)] rounded-xl p-5 sm:p-6 space-y-3">
          <h2 id="brand-guides-heading" className="text-lg font-bold text-[var(--brand-text)]">Helpful Repair Guides</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
            {guides.map((guide) => (
              <Link
                key={guide._id}
                href={`/blog/${guide.slug}`}
                className="min-h-[44px] flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-[var(--brand-bg)] border border-[var(--brand-border)] hover:border-[var(--brand-primary)] font-semibold text-[var(--brand-primary)]"
              >
                <span>{guide.title}</span>
                <span aria-hidden="true">→</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <FaqSection items={faqs} />

      <DiagnosisCtaBanner
        settings={settings}
        title={`Need ${brand.name} Service in ${biz.address.city}?`}
        subtitle="Share your device model and symptom on WhatsApp for a free initial diagnosis before paid work."
        contained
      />
    </div>
  );
}
