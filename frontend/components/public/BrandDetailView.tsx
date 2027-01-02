import Link from 'next/link';
import { ANALYTICS_EVENTS, resolveBusinessSettings, type FaqItemDto } from '@servicedunia/contracts';
import { resolveAssetUrl, type Blog, type Brand, type DeviceModel, type Service, type SiteSettings } from '@/lib/api';
import { resolveGalleryImages } from '@/lib/media';
import { getBrandOfficialSupport } from '@/lib/brandMetadata';
import { getBrandRepairProfile } from '@/lib/brandKnowledge';
import { TrackedActionLink } from '@/components/analytics/TrackedActionLink';
import { BreadcrumbNav } from '@/components/ui/Card';
import { ImageGallery } from '@/components/public/ImageGallery';
import { ServiceCardGrid } from '@/components/public/ServiceCardGrid';
import { BrandModelsSection } from '@/components/public/BrandModelsSection';
import { BrandRepairGuidanceSection } from '@/components/public/BrandRepairGuidanceSection';
import { ServiceProcessTimeline } from '@/components/public/ServiceProcessTimeline';
import { RelatedGuidesSection } from '@/components/public/RelatedGuidesSection';
import { FaqSection } from '@/components/public/FaqSection';
import { DiagnosisCtaBanner } from '@/components/public/DiagnosisCtaBanner';

const TYPE_LABELS: Record<string, string> = {
  LAPTOP: 'Laptop',
  DESKTOP: 'Desktop',
  MACBOOK: 'MacBook',
  MOTHERBOARD: 'Motherboard',
  STORAGE: 'Storage & Drives',
  MONITOR: 'Monitor',
  PRINTER: 'Printer',
  SCANNER: 'Scanner',
  NETWORKING: 'Networking',
  CCTV: 'CCTV & Surveillance',
  MOBILE_PHONE: 'Mobile',
};

export function BrandDetailView({
  brand,
  models = [],
  services,
  relatedBrands = [],
  guides,
  faqs,
  settings,
  breadcrumbs,
}: {
  brand: Brand;
  models?: DeviceModel[];
  services: Service[];
  relatedBrands?: Brand[];
  guides: Blog[];
  faqs: FaqItemDto[];
  settings: SiteSettings;
  breadcrumbs: Array<{ label: string; href: string }>;
}) {
  const biz = resolveBusinessSettings(settings);
  const centerImages = resolveGalleryImages({
    images: settings.centerGallery,
    fallbackAlt: `${brand.name} repair bench at ${biz.brandName} ${biz.address.city}`,
    resolveUrl: resolveAssetUrl,
  });
  const profile = getBrandRepairProfile(brand);
  const { isCctvBrand } = getBrandOfficialSupport(brand);
  const families = brand.modelFamilies || [];
  const primaryArea = settings.serviceAreas?.find((a) => a.status === 'PUBLISHED' && a.isPrimary);

  return (
    <div className="section-pad max-w-6xl mx-auto px-4 sm:px-6 space-y-6 sm:space-y-8">
      <BreadcrumbNav items={breadcrumbs} />

      <section className="space-y-4">
        <h1 className="font-extrabold text-[var(--brand-text)]">{brand.name} Repair &amp; Diagnostics in {biz.address.city}</h1>
        <p className="text-sm sm:text-base text-[var(--brand-muted)] max-w-3xl leading-relaxed">
          Independent {brand.name} inspection, parts replacement, and troubleshooting at {biz.brandName} in {biz.address.city}, {biz.address.district}, {biz.address.state}.
        </p>
        {brand.relationshipNote && <p className="text-xs sm:text-sm text-[var(--brand-muted)]">{brand.relationshipNote}</p>}
        <div className="hidden sm:flex items-center gap-3 pt-1">
          <TrackedActionLink
            eventName={ANALYTICS_EVENTS.WHATSAPP_DIAGNOSIS_CLICK}
            placement="brand_hero"
            targetType="whatsapp"
            href={biz.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] bg-[var(--brand-green)] hover:bg-[var(--brand-green-hover)] text-white px-5 py-2.5 rounded-lg font-semibold transition-colors text-sm sm:text-base inline-flex items-center justify-center"
          >
            Talk to a Technician
          </TrackedActionLink>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-[var(--brand-muted)]">
          {primaryArea && (
            <span>Repair Centre: <Link href={`/locations/${primaryArea.slug}`} className="font-semibold text-[var(--brand-primary)] hover:underline">{primaryArea.name}, {primaryArea.district} →</Link></span>
          )}
          {isCctvBrand && (
            <span>Smart Quote: <Link href={`/quote?brand=${brand.slug}`} className="font-semibold text-[var(--brand-primary)] hover:underline">{brand.name} CCTV Catalogue →</Link></span>
          )}
          {relatedBrands.map((rb) => (
            <span key={rb._id}>Related: <Link href={`/brands/${rb.slug}`} className="font-semibold text-[var(--brand-primary)] hover:underline">{rb.name} →</Link></span>
          ))}
        </div>
        {centerImages.length > 0 && (
          <ImageGallery images={centerImages} label={`${brand.name} Service Center Gallery`} aspect="feature" sizes="(max-width: 768px) 100vw, 800px" />
        )}
      </section>

      <section aria-labelledby="brand-issues-heading" className="border-t border-[var(--brand-border)] pt-6 space-y-3">
        <h2 id="brand-issues-heading" className="font-bold text-[var(--brand-text)]">Common {brand.name} Issues &amp; Model Compatibility</h2>
        <ul className="space-y-2 text-sm text-[var(--brand-muted)]">
          {profile.commonIssues.map((issue) => (
            <li key={issue} className="flex items-start gap-2.5"><span className="font-bold text-[var(--brand-primary)] shrink-0" aria-hidden="true">•</span><span>{issue}</span></li>
          ))}
        </ul>
        <p className="text-xs sm:text-sm text-[var(--brand-muted)] pt-1">{profile.modelGuidance}</p>
      </section>

      {families.length > 0 && (
        <section aria-labelledby="brand-families-heading" className="border-t border-[var(--brand-border)] pt-6 space-y-3">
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
            Message our {biz.address.city} team on WhatsApp or visit <Link href="/services" className="font-semibold text-[var(--brand-primary)] hover:underline">all repair services</Link> for compatible inspection options.
          </p>
        )}
      </section>

      <BrandRepairGuidanceSection brand={brand} settings={settings} />

      <BrandModelsSection brandName={brand.name} models={models} />

      <ServiceProcessTimeline />

      <RelatedGuidesSection guides={guides} title="Helpful Repair Guides" headingId="brand-guides-heading" />

      <FaqSection items={faqs} />
      <DiagnosisCtaBanner settings={settings} title={`Need ${brand.name} Service in ${biz.address.city}?`} subtitle="Share your device model and symptom on WhatsApp for bench inspection before paid work." contained />
    </div>
  );
}
