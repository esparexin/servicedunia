import Link from 'next/link';
import { resolveBusinessSettings, type FaqItemDto } from '@servicedunia/contracts';
import { resolveAssetUrl, type AboutData, type Category, type SiteSettings } from '@/lib/api';
import { resolveGalleryImages } from '@/lib/media';
import { BreadcrumbNav } from '@/components/ui/Card';
import { ImageGallery } from '@/components/public/ImageGallery';
import { StateBanner } from '@/components/ui/StateBanner';
import { CategoryCardGrid } from '@/components/public/CategoryCardGrid';
import { IndependentRepairSection } from '@/components/public/IndependentRepairSection';
import { ServiceProcessTimeline } from '@/components/public/ServiceProcessTimeline';
import { FaqSection } from '@/components/public/FaqSection';
import { DiagnosisCtaBanner } from '@/components/public/DiagnosisCtaBanner';

export function AboutView({
  about,
  categories,
  faqs,
  settings,
  breadcrumbs,
  unavailable = false,
}: {
  about: AboutData | null;
  categories: Category[];
  faqs: FaqItemDto[];
  settings: SiteSettings;
  breadcrumbs: Array<{ label: string; href: string }>;
  unavailable?: boolean;
}) {
  const biz = resolveBusinessSettings(settings);
  const aboutImages = resolveGalleryImages({
    images: about?.images,
    legacyUrl: about?.image,
    fallbackAlt: `${biz.brandName} service center in ${biz.address.city}, ${biz.address.district}`,
    resolveUrl: resolveAssetUrl,
  });
  const storyText =
    about?.description ||
    `${biz.brandName} is an independent computer repair service center in ${biz.address.city}, ${biz.address.district}, providing diagnostics and service for laptops, desktops, MacBooks, and data storage devices.`;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 section-pad space-y-6 sm:space-y-8">
      <BreadcrumbNav items={breadcrumbs} />
      {unavailable && (
        <StateBanner tone="warning" message="Live service details are temporarily refreshing. Message us on WhatsApp for instant support." submessage="తాజా వివరాలు తాత్కాలికంగా లోడ్ అవ్వడం లేదు. సహాయం కోసం WhatsApp లో మెసేజ్ చేయండి." />
      )}

      <section className={aboutImages.length > 0 ? 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start' : 'max-w-3xl space-y-3'}>
        <div className={aboutImages.length > 0 ? 'lg:col-span-7 space-y-3 min-w-0' : 'space-y-3'}>
          <h1 className="font-extrabold text-[var(--brand-text)]">
            About <span className="text-gradient">{biz.brandName}</span>
          </h1>
          <p className="text-[var(--brand-muted)] text-sm sm:text-base leading-relaxed">{storyText}</p>
          <p className="text-xs sm:text-sm">
            <Link href="/locations/macherla" className="min-h-[44px] inline-flex items-center font-semibold text-[var(--brand-primary)] hover:underline">
              {biz.address.city} service centre coverage →
            </Link>
          </p>
        </div>

        {aboutImages.length > 0 && (
          <div className="lg:col-span-5 min-w-0">
            <ImageGallery
              images={aboutImages}
              label={`Inside ${biz.brandName} ${biz.address.city}`}
              aspect="feature"
              priorityFirst
              sizes="(max-width: 1024px) 100vw, 460px"
            />
          </div>
        )}
      </section>

      {(about?.mission || about?.vision) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-[var(--brand-border)] pt-6">
          {about.mission && (
            <section className="space-y-1.5">
              <h2 className="text-lg font-bold text-[var(--brand-text)]">Our Mission</h2>
              <p className="text-[var(--brand-muted)] text-sm sm:text-base leading-relaxed">{about.mission}</p>
            </section>
          )}
          {about.vision && (
            <section className="space-y-1.5">
              <h2 className="text-lg font-bold text-[var(--brand-text)]">Our Vision</h2>
              <p className="text-[var(--brand-muted)] text-sm sm:text-base leading-relaxed">{about.vision}</p>
            </section>
          )}
        </div>
      )}

      {categories.length > 0 && (
        <section aria-labelledby="about-services-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="about-services-heading" className="font-bold text-[var(--brand-text)]">
              Services We Provide in {biz.address.city}
            </h2>
            <Link href="/services" className="min-h-[44px] inline-flex items-center text-xs sm:text-sm font-semibold text-[var(--brand-primary)] hover:underline">
              Browse all services →
            </Link>
          </div>
          <CategoryCardGrid categories={categories} headingLevel="h3" />
        </section>
      )}

      <IndependentRepairSection settings={settings} />

      <ServiceProcessTimeline />

      <FaqSection items={faqs} />

      <DiagnosisCtaBanner settings={settings} contained />
    </div>
  );
}
