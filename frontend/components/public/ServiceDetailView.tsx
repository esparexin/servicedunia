import Link from 'next/link';
import type { BlogDto, ServiceDto, SiteSettingsDto } from '@servicedunia/contracts';
import { ANALYTICS_EVENTS, resolveBusinessSettings } from '@servicedunia/contracts';
import { TrackedActionLink } from '@/components/analytics/TrackedActionLink';
import { BreadcrumbNav } from '@/components/ui/Card';
import { DiagnosisCtaBanner } from '@/components/public/DiagnosisCtaBanner';
import { FaqSection } from '@/components/public/FaqSection';
import { RelatedGuidesSection } from '@/components/public/RelatedGuidesSection';
import { ServiceProcessTimeline } from '@/components/public/ServiceProcessTimeline';
import { ServiceSpecsSection } from '@/components/public/ServiceSpecsSection';
import { ImageGallery } from '@/components/public/ImageGallery';
import { resolveAssetUrl } from '@/lib/api';
import { resolveGalleryImages } from '@/lib/media';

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
  const galleryImages = resolveGalleryImages({
    images: service.images,
    legacyUrl: service.image?.secure_url,
    fallbackAlt: `${service.title} at ${biz.brandName} ${biz.address.city}, ${biz.address.district}`,
    resolveUrl: resolveAssetUrl,
  });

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

      <section className={galleryImages.length > 0 ? 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start' : 'max-w-3xl space-y-3'}>
        <div className={galleryImages.length > 0 ? 'lg:col-span-7 space-y-3.5 min-w-0' : 'space-y-3.5'}>
          <h1 className="font-extrabold text-[var(--brand-text)] leading-tight">{service.title}</h1>
          <p className="text-[var(--brand-muted)] text-sm sm:text-base leading-relaxed">{service.shortDescription}</p>
          <p className="text-xs sm:text-sm text-[var(--brand-muted)]">
            {service.price ? <><strong className="text-[var(--brand-text)]">{service.price}</strong> · </> : null}
            Written quote before work · {biz.address.city}, {biz.address.district}
          </p>
          <div className="hidden sm:flex items-center gap-3 pt-1">
            <TrackedActionLink
              eventName={ANALYTICS_EVENTS.WHATSAPP_DIAGNOSIS_CLICK}
              placement="service_detail_hero"
              targetType="whatsapp"
              href={biz.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] bg-[var(--brand-green)] hover:bg-[var(--brand-green-hover)] text-white px-5 py-2.5 rounded-lg font-semibold transition-colors text-sm sm:text-base inline-flex items-center justify-center"
            >
              Talk to a Technician
            </TrackedActionLink>
          </div>
        </div>

        {galleryImages.length > 0 && (
          <div className="lg:col-span-5 min-w-0">
            <ImageGallery
              images={galleryImages}
              label={service.title}
              aspect="card"
              priorityFirst
              sizes="(max-width: 1024px) 100vw, 420px"
            />
          </div>
        )}
      </section>

      {service.description && (
        <section className="border-t border-[var(--brand-border)] pt-6 space-y-2">
          <h2 className="text-lg font-bold text-[var(--brand-text)]">About This Service</h2>
          <p className="text-[var(--brand-muted)] leading-relaxed text-sm sm:text-base">{service.description}</p>
        </section>
      )}

      <ServiceSpecsSection service={service} categorySlug={categorySlug} />

      <ServiceProcessTimeline />

      <FaqSection items={service.faqItems} />

      <RelatedGuidesSection guides={relatedGuides} />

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
        subtitle="Chat on WhatsApp for bench inspection and a transparent quote before repair."
      />
    </div>
  );
}
