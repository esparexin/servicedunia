import Link from 'next/link';
import type { BlogDto, ServiceDto, SiteSettingsDto } from '@servicedunia/contracts';
import { buildWhatsAppUrl, resolveBusinessSettings } from '@servicedunia/contracts';
import { BreadcrumbNav } from '@/components/ui/Card';
import { DiagnosisCtaBanner } from '@/components/public/DiagnosisCtaBanner';
import { FaqSection } from '@/components/public/FaqSection';
import { resolveAssetUrl } from '@/lib/api';

const STEPS = ['Diagnosis', 'Quote & Approval', 'Repair', 'Testing', 'Delivery'];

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
  const imageSrc = service.image?.secure_url ? resolveAssetUrl(service.image.secure_url) : '/logo.png';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 section-pad space-y-8">
      <BreadcrumbNav
        items={[
          { label: 'Home', href: '/' },
          { label: 'Services', href: '/services' },
          { label: cat?.name || 'Category', href: `/services/${categorySlug}` },
          { label: service.title },
        ]}
      />

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-10 items-start">
        <div className="md:col-span-7 order-2 md:order-1 space-y-4">
          <p className="text-xs font-semibold text-[var(--brand-green)]">{cat?.name || 'IT Service'}</p>
          <h1 className="font-extrabold text-[var(--brand-text)] leading-tight">{service.title}</h1>
          <p className="text-[var(--brand-muted)] text-sm sm:text-base leading-relaxed">{service.shortDescription}</p>
          <div className="flex flex-wrap items-center gap-4 pt-1">
            <span className="text-xl font-bold text-[var(--brand-text)]">{service.price || 'Free Diagnosis'}</span>
            <a
              href={buildWhatsAppUrl(`Hi ${biz.brandName}, I need assistance with ${service.title}.`, biz.whatsappNumber)}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[var(--brand-green)] hover:bg-[var(--brand-green-hover)] text-white px-6 py-3 rounded-lg font-semibold transition-colors text-sm sm:text-base inline-flex items-center"
            >
              WhatsApp Free Diagnosis
            </a>
          </div>
        </div>

        <div className="md:col-span-5 order-1 md:order-2 h-[200px] sm:h-[240px] bg-white rounded-xl p-4 flex items-center justify-center">
          <img src={imageSrc} alt={service.title} className="max-h-full w-auto object-contain rounded-lg" />
        </div>
      </div>

      {service.description && (
        <section className="border-t border-[var(--brand-border)] pt-6 max-w-3xl">
          <h2 className="text-lg font-bold mb-2 text-[var(--brand-text)]">About This Service</h2>
          <p className="text-[var(--brand-muted)] leading-relaxed text-sm sm:text-base">{service.description}</p>
        </section>
      )}

      <section className="border-t border-[var(--brand-border)] pt-6">
        <h2 className="text-lg font-bold mb-4 text-[var(--brand-text)]">Our Service Process</h2>
        <ol className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          {STEPS.map((label, i) => (
            <li key={label} className="space-y-1">
              <span className="text-xs font-bold text-[var(--brand-primary)] block">0{i + 1}</span>
              <span className="text-sm font-semibold text-[var(--brand-text)] block">{label}</span>
            </li>
          ))}
        </ol>
      </section>

      <FaqSection items={service.faqItems} />

      {relatedGuides.length > 0 && (
        <section className="border-t border-[var(--brand-border)] pt-6 max-w-3xl space-y-2.5">
          <h2 className="text-lg font-bold text-[var(--brand-text)]">Related Repair &amp; Troubleshooting Guides</h2>
          <ul className="space-y-2 text-sm">
            {relatedGuides.map((guide) => (
              <li key={guide._id}>
                <Link href={`/blog/${guide.slug}`} className="font-semibold text-[var(--brand-primary)] hover:underline">
                  {guide.title} →
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm border-t border-[var(--brand-border)] pt-4">
        <Link href="/services" className="font-semibold text-[var(--brand-primary)] hover:underline">
          ← All Service Categories
        </Link>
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
