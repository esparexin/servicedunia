import Link from 'next/link';
import type { BlogDto, ServiceDto, SiteSettingsDto } from '@servicedunia/contracts';
import { ANALYTICS_EVENTS, buildWhatsAppUrl, resolveBusinessSettings } from '@servicedunia/contracts';
import { TrackedActionLink } from '@/components/analytics/TrackedActionLink';
import { BreadcrumbNav } from '@/components/ui/Card';
import { DiagnosisCtaBanner } from '@/components/public/DiagnosisCtaBanner';
import { FaqSection } from '@/components/public/FaqSection';
import { ServiceProcessTimeline } from '@/components/public/ServiceProcessTimeline';
import { ServiceSpecsSection } from '@/components/public/ServiceSpecsSection';
import { resolveAssetUrl } from '@/lib/api';

export function ServiceDetailView({
  service,
  categorySlug,
  settings,
  relatedGuides = [],
}: {
  service: ServiceDto;
  categorySlug: string;
  settings?: SiteSettingsDto;
  relatedGuides?: BlogDto[];
}) {
  const biz = resolveBusinessSettings(settings);
  const cat = typeof service.category === 'object' ? service.category : null;
  const imageSrc = service.image?.secure_url ? resolveAssetUrl(service.image.secure_url) : '';
  const highlights = [
    { label: 'Inspection', value: service.price || 'Free Diagnosis' },
    { label: 'Approval', value: 'Written Quote First' },
    { label: 'Service Desk', value: `${biz.address.city}, ${biz.address.district}` },
    { label: 'Hours', value: biz.openingHours.label },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 section-pad space-y-6 sm:space-y-8">
      <BreadcrumbNav
        items={[
          { label: 'Home', href: '/' },
          { label: 'Services', href: '/services' },
          { label: cat?.name || 'Category', href: `/services/${categorySlug}` },
          { label: service.title },
        ]}
      />

      <section className="bg-white border border-[var(--brand-border)] rounded-2xl p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4 min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand-green)]">{cat?.name || 'IT Service'}</p>
          <h1 className="font-extrabold text-[var(--brand-text)] leading-tight">{service.title}</h1>
          <p className="text-[var(--brand-muted)] text-sm sm:text-base leading-relaxed">{service.shortDescription}</p>
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 pt-1">
            <TrackedActionLink
              eventName={ANALYTICS_EVENTS.WHATSAPP_DIAGNOSIS_CLICK}
              placement="service_detail_hero"
              targetType="whatsapp"
              href={buildWhatsAppUrl(`Hi ${biz.brandName}, I need assistance with ${service.title}.`, biz.whatsappNumber)}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] w-full sm:w-auto bg-[var(--brand-green)] hover:bg-[var(--brand-green-hover)] text-white px-5 py-2.5 rounded-lg font-semibold transition-colors text-sm sm:text-base inline-flex items-center justify-center"
            >
              WhatsApp Free Diagnosis
            </TrackedActionLink>
            <TrackedActionLink
              eventName={ANALYTICS_EVENTS.PHONE_CALL_CLICK}
              placement="service_detail_hero"
              targetType="phone"
              href={biz.phoneHref}
              className="min-h-[44px] w-full sm:w-auto border border-[var(--brand-primary)] text-[var(--brand-primary)] hover:bg-[var(--brand-primary-light)] px-5 py-2.5 rounded-lg font-semibold text-sm sm:text-base inline-flex items-center justify-center"
            >
              Call {biz.phoneDisplay}
            </TrackedActionLink>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-3 min-w-0">
          {imageSrc && (
            <div className="h-[180px] bg-[var(--brand-bg)] border border-[var(--brand-border)] rounded-xl p-3 flex items-center justify-center">
              <img src={imageSrc} alt={`${service.title} — ${biz.brandName} ${biz.address.city}`} className="max-h-full w-auto object-contain rounded-lg" />
            </div>
          )}
          <dl className="grid grid-cols-2 gap-2.5 bg-[var(--brand-bg)] border border-[var(--brand-border)] rounded-xl p-3.5 text-xs">
            {highlights.map((item) => (
              <div key={item.label} className="min-w-0">
                <dt className="text-[var(--brand-muted)] font-medium">{item.label}</dt>
                <dd className="font-bold text-[var(--brand-text)] mt-0.5 leading-snug">{item.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {service.description && (
        <section className="bg-white border border-[var(--brand-border)] rounded-xl p-5 sm:p-6 space-y-2">
          <h2 className="text-lg font-bold text-[var(--brand-text)]">About This Service</h2>
          <p className="text-[var(--brand-muted)] leading-relaxed text-sm sm:text-base">{service.description}</p>
        </section>
      )}

      <ServiceSpecsSection service={service} categorySlug={categorySlug} />

      <ServiceProcessTimeline />

      <FaqSection items={service.faqItems} />

      {relatedGuides.length > 0 && (
        <section className="bg-white border border-[var(--brand-border)] rounded-xl p-5 sm:p-6 space-y-3">
          <h2 className="text-lg font-bold text-[var(--brand-text)]">Related Repair &amp; Troubleshooting Guides</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
            {relatedGuides.map((guide) => (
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

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm pt-2">
        <Link href="/services" className="font-semibold text-[var(--brand-primary)] hover:underline">← All Services</Link>
        <Link href={`/services/${categorySlug}`} className="text-[var(--brand-muted)] hover:text-[var(--brand-primary)] hover:underline">
          More {cat?.name || 'Category'} Services →
        </Link>
      </div>

      <DiagnosisCtaBanner
        settings={settings}
        contained
        title="Ready to Get Your Device Fixed?"
        subtitle="Chat on WhatsApp or call us for a free diagnosis and transparent quote."
        whatsappMessage={`Hi ${biz.brandName}, I would like a free diagnosis for ${service.title}.`}
      />
    </div>
  );
}
