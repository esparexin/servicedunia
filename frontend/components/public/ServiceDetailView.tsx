import Link from 'next/link';
import type { ServiceDto, SiteSettingsDto } from '@servicedunia/contracts';
import { buildWhatsAppUrl, resolveBusinessSettings } from '@servicedunia/contracts';
import { BreadcrumbNav } from '@/components/ui/Card';
import { DiagnosisCtaBanner } from '@/components/public/DiagnosisCtaBanner';
import { resolveAssetUrl } from '@/lib/api';

const STEPS = [
  'Diagnosis',
  'Quote & Approval',
  'Repair',
  'Testing',
  'Delivery',
];

export function ServiceDetailView({
  service,
  categorySlug,
  settings,
}: {
  service: ServiceDto;
  categorySlug: string;
  settings?: SiteSettingsDto;
}) {
  const biz = resolveBusinessSettings(settings);
  const cat = typeof service.category === 'object' ? service.category : null;
  const imageSrc = service.image?.secure_url ? resolveAssetUrl(service.image.secure_url) : '/logo.png';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 section-pad">
      <BreadcrumbNav
        items={[
          { label: 'Home', href: '/' },
          { label: 'Services', href: '/services' },
          { label: cat?.name || 'Category', href: `/services/${categorySlug}` },
          { label: service.title },
        ]}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="order-2 md:order-1">
          <p className="text-xs font-semibold text-[#2E6F00] mb-2 uppercase tracking-wider">
            {cat?.name || 'IT Service'}
          </p>
          <h1 className="font-extrabold mb-3 text-slate-900 leading-tight">{service.title}</h1>
          <p className="text-slate-600 text-sm sm:text-base leading-relaxed mb-5">
            {service.shortDescription}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xl font-bold text-slate-900">
              {service.price || 'Free Diagnosis'}
            </span>
            <a
              href={buildWhatsAppUrl(`Hi ${biz.brandName}, I need assistance with ${service.title}.`, biz.whatsappNumber)}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#2E6F00] hover:bg-[#245700] text-white px-6 py-3 rounded-lg font-semibold transition-colors text-sm sm:text-base inline-flex items-center"
            >
              WhatsApp Free Diagnosis
            </a>
          </div>
        </div>

        <div className="relative h-[220px] sm:h-[260px] md:h-auto order-1 md:order-2 bg-white rounded-xl border border-slate-200 p-3 flex items-center justify-center">
          <img
            src={imageSrc}
            alt={service.title}
            className="max-h-full w-auto object-contain rounded-lg"
          />
        </div>
      </div>

      {service.description && (
        <section className="bg-white border border-slate-200 rounded-xl p-5 mb-5">
          <h2 className="text-lg font-bold mb-2 text-slate-900">About This Service</h2>
          <p className="text-slate-600 leading-relaxed text-sm sm:text-base">{service.description}</p>
        </section>
      )}

      <section className="bg-white border border-slate-200 rounded-xl p-5 mb-6">
        <h2 className="text-lg font-bold mb-4 text-slate-900">Our Service Process</h2>
        <ol className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          {STEPS.map((label, i) => (
            <li key={label} className="flex sm:flex-col items-center gap-3 sm:gap-2 p-3 rounded-lg bg-slate-50 border border-slate-100 text-center">
              <span className="w-7 h-7 rounded-md bg-[var(--brand-primary)] text-white flex items-center justify-center font-bold text-xs flex-shrink-0">
                0{i + 1}
              </span>
              <span className="text-xs font-semibold text-slate-800">{label}</span>
            </li>
          ))}
        </ol>
      </section>

      {service.faqItems && service.faqItems.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl p-5 mb-6 space-y-3">
          <h2 className="text-lg font-bold text-slate-900">Frequently Asked Questions</h2>
          {service.faqItems.map((faq) => (
            <details key={faq.question} className="border border-slate-200 rounded-xl p-3">
              <summary className="font-semibold text-slate-900 cursor-pointer text-sm sm:text-base">
                {faq.question}
              </summary>
              <p className="text-slate-600 text-sm mt-2">{faq.answer}</p>
            </details>
          ))}
        </section>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm mb-6 border-t border-slate-200 pt-4">
        <Link href="/blog" className="font-semibold text-[var(--brand-primary)] hover:underline">
          Read Troubleshooting &amp; Maintenance Guides
        </Link>
        <Link href="/services" className="font-semibold text-slate-700 hover:underline">
          All Service Categories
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
