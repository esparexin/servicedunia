import Link from 'next/link';
import { ANALYTICS_EVENTS, resolveBusinessSettings, type FaqItemDto, type ServiceAreaDto } from '@servicedunia/contracts';
import { resolveAssetUrl, type Blog, type Brand, type Category, type Service, type SiteSettings } from '@/lib/api';
import { resolveGalleryImages } from '@/lib/media';
import { TrackedActionLink } from '@/components/analytics/TrackedActionLink';
import { BreadcrumbNav } from '@/components/ui/Card';
import { ImageGallery } from '@/components/public/ImageGallery';
import { StateBanner } from '@/components/ui/StateBanner';
import { CategoryCardGrid } from '@/components/public/CategoryCardGrid';
import { ServiceCardGrid } from '@/components/public/ServiceCardGrid';
import { ServiceProcessTimeline } from '@/components/public/ServiceProcessTimeline';
import { RelatedGuidesSection } from '@/components/public/RelatedGuidesSection';
import { FaqSection } from '@/components/public/FaqSection';
import { DiagnosisCtaBanner } from '@/components/public/DiagnosisCtaBanner';

export function LocationDetailView({
  area,
  categories,
  services,
  brands,
  blogs,
  faqs,
  settings,
  breadcrumbs,
  sectionsUnavailable = false,
}: {
  area: ServiceAreaDto;
  categories: Category[];
  services: Service[];
  brands: Brand[];
  blogs: Blog[];
  faqs: FaqItemDto[];
  settings: SiteSettings;
  breadcrumbs: Array<{ label: string; href: string }>;
  sectionsUnavailable?: boolean;
}) {
  const biz = resolveBusinessSettings(settings);
  const centerImages = resolveGalleryImages({
    images: settings.centerGallery,
    fallbackAlt: `${biz.brandName} computer repair center serving ${area.name}, ${biz.address.district}`,
    resolveUrl: resolveAssetUrl,
  });
  const popularServices = (services.some((s) => s.isPopular) ? services.filter((s) => s.isPopular) : services).slice(0, 6);
  const isHub = Boolean(area.isPrimary);
  const hubAddress = `${biz.address.street}, ${biz.address.city}, ${biz.address.district}, ${biz.address.stateCode} ${biz.address.postalCode}`;

  return (
    <div className="section-pad max-w-6xl mx-auto px-4 sm:px-6 space-y-6 sm:space-y-8">
      <BreadcrumbNav items={breadcrumbs} />
      {sectionsUnavailable && (
        <StateBanner tone="warning" message="Some repair divisions or guides are temporarily refreshing. Contact us on WhatsApp for quick help." submessage="కొన్ని సర్వీసుల వివరాలు తాత్కాలికంగా లోడ్ అవ్వడం లేదు. తక్షణ సహాయం కోసం WhatsApp లో మెసేజ్ చేయండి." />
      )}
      <section className="space-y-4">
        <div className="space-y-2">
          <h1 className="font-extrabold text-[var(--brand-text)]">
            {isHub ? `Laptop, MacBook, Desktop Repair & Data Recovery in ${area.name}` : `Laptop, MacBook, Desktop Repair & Data Recovery for ${area.name}`}
          </h1>
          <p className="text-sm sm:text-base text-[var(--brand-muted)] max-w-3xl leading-relaxed">
            {isHub
              ? `${biz.brandName} operates our physical repair centre at ${hubAddress}, providing free initial bench ` +
                'diagnosis, transparent quotes, laptop, MacBook & desktop repairs, and read-only data recovery.'
              : `${biz.brandName} operates solely from our ${biz.address.city} repair centre (no branch shop or ` +
                `doorstep van in ${area.name}). Visitors from ${area.name} can message WhatsApp first and bring ` +
                `devices to ${biz.address.city} for free diagnosis and written quotes.`}
          </p>
          {area.geoNote && <p className="text-xs sm:text-sm text-[var(--brand-muted)] max-w-3xl">{area.geoNote}</p>}
          {area.aliases && area.aliases.length > 0 && <p className="text-xs text-[var(--brand-muted)]">Also searched as: {area.aliases.join(', ')}</p>}
        </div>

        <div className="hidden sm:flex items-center gap-3">
          <TrackedActionLink
            eventName={ANALYTICS_EVENTS.WHATSAPP_DIAGNOSIS_CLICK}
            placement="location_hero"
            targetType="whatsapp"
            href={biz.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] bg-[var(--brand-green)] hover:bg-[var(--brand-green-hover)] text-white px-5 py-2.5 rounded-lg font-semibold transition-colors text-sm sm:text-base inline-flex items-center justify-center"
          >
            Talk to a Technician
          </TrackedActionLink>
        </div>
        {centerImages.length > 0 && (
          <ImageGallery images={centerImages} label={`${biz.brandName} ${biz.address.city} Service Center`} aspect="feature" sizes="(max-width: 768px) 100vw, 800px" />
        )}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs sm:text-sm bg-[var(--brand-bg)] border border-[var(--brand-border)] rounded-xl p-4">
          <div className="min-w-0">
            <p className="font-semibold text-[var(--brand-text)]">
              {isHub ? 'Repair Centre Address' : <Link href="/locations/macherla" className="text-[var(--brand-primary)] hover:underline">Primary Repair Centre ({biz.address.city}) →</Link>}
            </p>
            <p className="text-[var(--brand-muted)] mt-0.5">{hubAddress}</p>
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-[var(--brand-text)]">Working Hours</p>
            <p className="text-[var(--brand-muted)] mt-0.5">{biz.openingHours.label}</p>
          </div>
          <div className="min-w-0 space-y-0.5">
            <p className="font-semibold text-[var(--brand-text)]">Contact &amp; Directions</p>
            <p className="flex flex-wrap gap-x-3 gap-y-1 mt-0.5">
              <TrackedActionLink
                eventName={ANALYTICS_EVENTS.PHONE_CALL_CLICK}
                placement="location_details"
                targetType="phone"
                href={biz.phoneHref}
                className="font-semibold text-[var(--brand-primary)] hover:underline"
              >
                {biz.phoneDisplay}
              </TrackedActionLink>
              <TrackedActionLink
                eventName={ANALYTICS_EVENTS.GOOGLE_MAPS_CLICK}
                placement="location_details"
                targetType="google_maps"
                href={biz.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[var(--brand-primary)] hover:underline"
              >
                Google Maps →
              </TrackedActionLink>
            </p>
          </div>
        </div>
      </section>

      {categories.length > 0 && (
        <section aria-labelledby="location-categories-heading" className="space-y-4">
          <h2 id="location-categories-heading" className="font-bold text-[var(--brand-text)]">Repair Divisions</h2>
          <CategoryCardGrid categories={categories} headingLevel="h3" />
        </section>
      )}

      {popularServices.length > 0 && (
        <section aria-labelledby="location-services-heading" className="space-y-4">
          <h2 id="location-services-heading" className="font-bold text-[var(--brand-text)]">Popular Services</h2>
          <ServiceCardGrid services={popularServices} />
        </section>
      )}

      <ServiceProcessTimeline />

      {brands.length > 0 && (
        <section aria-labelledby="location-brands-heading" className="border-t border-[var(--brand-border)] pt-6 space-y-3">
          <h2 id="location-brands-heading" className="font-bold text-[var(--brand-text)]">Supported Device Brands</h2>
          <div className="flex flex-wrap gap-2">
            {brands.map((b) => (
              <Link
                key={b._id}
                href={`/brands/${b.slug}`}
                className="min-h-[44px] inline-flex items-center px-3.5 py-1.5 rounded-lg bg-[var(--brand-bg)] border border-[var(--brand-border)] text-xs sm:text-sm font-semibold text-[var(--brand-primary)] hover:border-[var(--brand-primary)]"
              >
                {b.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      <RelatedGuidesSection guides={blogs.slice(0, 4)} title="Troubleshooting & Care Guides" headingId="location-guides-heading" />

      <FaqSection items={faqs} />
      <DiagnosisCtaBanner settings={settings} contained />
    </div>
  );
}
