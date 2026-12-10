import { BUSINESS_SETTINGS, buildWhatsAppUrl } from '@servicedunia/contracts';

const SERVICE_AREAS = ['Macherla', 'Narasaraopet', 'Sattenapalle', 'Vinukonda', 'Gurazala', 'Palnadu'];

export function HeroBanner() {
  return (
    <section className="relative overflow-hidden section-pad">
      <div className="absolute inset-0 bg-gradient-to-br from-blue-100/60 via-transparent to-orange-50/40 pointer-events-none" />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center relative">
        <span className="inline-block px-3 py-1 text-xs font-semibold bg-orange-100 text-orange-800 border border-orange-200 rounded-full mb-3">
          📍 {BUSINESS_SETTINGS.address.city}, {BUSINESS_SETTINGS.address.district} – {BUSINESS_SETTINGS.address.state}
        </span>
        <h1 className="font-extrabold leading-tight mb-3 text-blue-900">
          Laptop &amp; CCTV Repair in
          <br />
          <span className="text-gradient">
            {BUSINESS_SETTINGS.address.city}, {BUSINESS_SETTINGS.address.district}
          </span>
        </h1>
        <p className="text-slate-600 text-base sm:text-lg max-w-xl mx-auto mb-5">
          Free Diagnosis · Transparent Quotes · Chip-Level &amp; IT Care
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center mb-5">
          <a
            href={buildWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="gradient-accent px-8 py-3.5 rounded-xl font-bold text-base hover:shadow-lg hover:opacity-95 transition-all text-white inline-flex items-center justify-center"
          >
            WhatsApp Free Diagnosis
          </a>
          <a
            href={BUSINESS_SETTINGS.phoneHref}
            className="flex items-center justify-center gap-2 border-2 border-orange-500 text-orange-700 bg-white px-8 py-3.5 rounded-xl font-bold text-base hover:bg-orange-50 transition-colors"
          >
            Call Us Now
          </a>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {SERVICE_AREAS.map((area) => (
            <span
              key={area}
              className="px-3 py-1 border border-blue-200 text-blue-800 rounded-full text-xs font-semibold bg-white/80"
            >
              📍 {area}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
