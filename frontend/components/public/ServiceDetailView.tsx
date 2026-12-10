import type { ServiceDto, SiteSettingsDto } from '@servicedunia/contracts';
import { buildWhatsAppUrl, resolveBusinessSettings } from '@servicedunia/contracts';
import { BreadcrumbNav } from '@/components/ui/Card';
import { DiagnosisCtaBanner } from '@/components/public/DiagnosisCtaBanner';
import { resolveAssetUrl } from '@/lib/api';

const STEPS = [
  { label: 'Diagnosis', icon: '🔍' },
  { label: 'Quote & Approval', icon: '📋' },
  { label: 'Repair', icon: '🔧' },
  { label: 'Testing', icon: '✅' },
  { label: 'Delivery', icon: '📦' },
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
          <span className="inline-block px-3 py-1 text-xs font-bold bg-orange-100 text-orange-800 border border-orange-200 rounded-full mb-3 uppercase tracking-wider">
            {cat?.name || 'IT Service'}
          </span>
          <h1 className="font-black mb-3 text-blue-900 leading-tight">{service.title}</h1>
          <p className="text-slate-600 text-sm sm:text-base leading-relaxed mb-5">
            {service.shortDescription}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-2xl font-black text-blue-900">
              {service.price || 'Free Diagnosis'}
            </span>
            <a
              href={buildWhatsAppUrl(`Hi ${biz.brandName}, I need assistance with ${service.title}.`, biz.whatsappNumber)}
              target="_blank"
              rel="noopener noreferrer"
              className="gradient-accent text-white px-6 py-3 rounded-xl font-bold hover:shadow-xl transition-all text-sm sm:text-base inline-flex items-center"
            >
              WhatsApp Free Diagnosis
            </a>
          </div>
        </div>

        <div className="relative h-[220px] sm:h-[260px] md:h-auto order-1 md:order-2 bg-white rounded-2xl border border-blue-100 p-3 flex items-center justify-center shadow-sm">
          <img
            src={imageSrc}
            alt={service.title}
            className="max-h-full w-auto object-contain rounded-xl"
          />
        </div>
      </div>

      {service.description && (
        <section className="bg-white border border-blue-100 shadow-sm rounded-2xl p-5 mb-5">
          <h2 className="text-lg font-bold mb-2 text-blue-900">About This Service</h2>
          <p className="text-slate-600 leading-relaxed text-sm sm:text-base">{service.description}</p>
        </section>
      )}

      <section className="bg-white border border-blue-100 shadow-sm rounded-2xl p-5 mb-6">
        <h2 className="text-lg font-bold mb-4 text-blue-900">Our Service Process</h2>
        <ol className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          {STEPS.map((step, i) => (
            <li key={step.label} className="flex sm:flex-col items-center gap-3 sm:gap-2 p-2 rounded-xl bg-slate-50 text-center">
              <span className="w-8 h-8 rounded-full bg-blue-700 text-white flex items-center justify-center font-bold text-sm flex-shrink-0">
                {i + 1}
              </span>
              <span aria-hidden="true" className="text-lg">{step.icon}</span>
              <span className="text-xs font-semibold text-slate-800">{step.label}</span>
            </li>
          ))}
        </ol>
      </section>

      {service.faqItems && service.faqItems.length > 0 && (
        <section className="bg-white border border-blue-100 shadow-sm rounded-2xl p-5 mb-6 space-y-3">
          <h2 className="text-lg font-bold text-blue-900">Frequently Asked Questions</h2>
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
