import Link from 'next/link';
import { resolveBusinessSettings, type FaqItemDto } from '@servicedunia/contracts';
import { resolveAssetUrl, type AboutData, type Category, type SiteSettings } from '@/lib/api';
import { resolveGalleryImages } from '@/lib/media';
import { BreadcrumbNav } from '@/components/ui/Card';
import { ImageGallery } from '@/components/public/ImageGallery';
import { StateBanner } from '@/components/ui/StateBanner';
import { CategoryCardGrid } from '@/components/public/CategoryCardGrid';
import { ServiceProcessTimeline } from '@/components/public/ServiceProcessTimeline';
import { FaqSection } from '@/components/public/FaqSection';
import { DiagnosisCtaBanner } from '@/components/public/DiagnosisCtaBanner';

const PRINCIPLES = [
  { title: 'Free Inspection', desc: 'Initial bench diagnosis at zero charge before paid repair starts.' },
  { title: 'Written Quotes', desc: 'Itemized approval estimates shared clearly before parts are ordered.' },
  { title: 'Data Privacy', desc: 'Customer files and storage drives are handled strictly confidentially.' },
  { title: 'Walk-In Support', desc: 'Direct service at Main Road, ICICI Bank Building, NMR Plaza, Macherla.' },
];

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
  const serviceAreaText =
    about?.serviceArea || `Serving ${biz.address.city}, ${biz.address.district}, ${biz.address.state}`;
  const storyText =
    about?.description ||
    `${biz.brandName} is an independent computer repair service center in ${biz.address.city}, ${biz.address.district}, providing diagnostics and service for laptops, desktops, MacBooks, and data storage devices.`;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 section-pad space-y-6 sm:space-y-8">
      <BreadcrumbNav items={breadcrumbs} />
      {unavailable && (
        <StateBanner tone="warning" message="Live service details are temporarily refreshing. Message us on WhatsApp for instant support." submessage="తాజా వివరాలు తాత్కాలికంగా లోడ్ అవ్వడం లేదు. సహాయం కోసం WhatsApp లో మెసేజ్ చేయండి." />
      )}

      <section className="bg-white border border-[var(--brand-border)] rounded-2xl p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-3 min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand-green)]">{serviceAreaText}</p>
          <h1 className="font-extrabold text-[var(--brand-text)]">
            About <span className="text-gradient">{biz.brandName}</span>
          </h1>
          <h2 className="text-base sm:text-lg font-bold text-[var(--brand-text)] pt-1">Our Story &amp; Local Focus</h2>
          <p className="text-[var(--brand-muted)] text-sm sm:text-base leading-relaxed">{storyText}</p>
          <p className="text-xs sm:text-sm pt-1">
            <Link href="/locations/macherla" className="font-semibold text-[var(--brand-primary)] hover:underline">
              View our {biz.address.city} service centre coverage →
            </Link>
          </p>
        </div>

        <div className="lg:col-span-5 min-w-0">
          {aboutImages.length > 0 ? (
            <ImageGallery
              images={aboutImages}
              label={`Inside ${biz.brandName} ${biz.address.city}`}
              aspect="feature"
              priorityFirst
              sizes="(max-width: 1024px) 100vw, 460px"
            />
          ) : (
            <div className="grid grid-cols-2 gap-3 bg-[var(--brand-bg)] border border-[var(--brand-border)] rounded-xl p-4">
              {PRINCIPLES.map((item) => (
                <div key={item.title} className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-[var(--brand-text)]">{item.title}</p>
                  <p className="text-xs text-[var(--brand-muted)] mt-0.5 leading-snug">{item.desc}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {(about?.mission || about?.vision) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {about.mission && (
            <section className="bg-white border border-[var(--brand-border)] rounded-xl p-5 sm:p-6 space-y-1.5">
              <h2 className="text-lg font-bold text-[var(--brand-text)]">Our Mission</h2>
              <p className="text-[var(--brand-muted)] text-sm sm:text-base leading-relaxed">{about.mission}</p>
            </section>
          )}
          {about.vision && (
            <section className="bg-white border border-[var(--brand-border)] rounded-xl p-5 sm:p-6 space-y-1.5">
              <h2 className="text-lg font-bold text-[var(--brand-text)]">Our Vision</h2>
              <p className="text-[var(--brand-muted)] text-sm sm:text-base leading-relaxed">{about.vision}</p>
            </section>
          )}
        </div>
      )}

      {categories.length > 0 && (
        <section aria-labelledby="about-services-heading" className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="about-services-heading" className="font-bold text-[var(--brand-text)]">
              Services We Provide in {biz.address.city}
            </h2>
            <Link href="/services" className="text-xs sm:text-sm font-semibold text-[var(--brand-primary)] hover:underline">
              Browse all services →
            </Link>
          </div>
          <CategoryCardGrid categories={categories} headingLevel="h3" />
        </section>
      )}

      <ServiceProcessTimeline />

      <FaqSection items={faqs} />

      <DiagnosisCtaBanner settings={settings} contained />
    </div>
  );
}
