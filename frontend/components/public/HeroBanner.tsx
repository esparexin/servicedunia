import { ANALYTICS_EVENTS, resolveBusinessSettings } from '@servicedunia/contracts';
import type { SiteSettings } from '@/lib/api';
import { TrackedActionLink } from '@/components/analytics/TrackedActionLink';

export function HeroBanner({ settings }: { settings?: SiteSettings }) {
  const biz = resolveBusinessSettings(settings);

  return (
    <section className="relative overflow-hidden section-pad">
      <div className="absolute inset-0 bg-gradient-to-br from-blue-100/60 via-transparent to-orange-50/40 pointer-events-none" />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center relative">
        <span className="inline-block px-3 py-1 text-xs font-semibold bg-orange-100 text-orange-800 border border-orange-200 rounded-full mb-3">
          📍 {biz.address.city}, {biz.address.district} – {biz.address.state}
        </span>
        <h1 className="font-extrabold leading-tight mb-3 text-blue-900">
          Laptop, Desktop &amp; Chip-Level Repair in
          <br />
          <span className="text-gradient">
            {biz.address.city}, {biz.address.district}
          </span>
        </h1>
        <p className="text-slate-600 text-base sm:text-lg max-w-xl mx-auto mb-5">
          Free Diagnosis · Data Recovery · Transparent Quotes · Approved IT Services
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center mb-5">
          <TrackedActionLink eventName={ANALYTICS_EVENTS.WHATSAPP_DIAGNOSIS_CLICK} placement="hero" targetType="whatsapp" href={biz.whatsappUrl} target="_blank" rel="noopener noreferrer" className="gradient-accent px-8 py-3.5 rounded-xl font-bold text-base hover:shadow-lg hover:opacity-95 transition-all text-white inline-flex items-center justify-center">
            WhatsApp Free Diagnosis
          </TrackedActionLink>
          <TrackedActionLink eventName={ANALYTICS_EVENTS.PHONE_CALL_CLICK} placement="hero" targetType="phone" href={biz.phoneHref} className="flex items-center justify-center gap-2 border-2 border-orange-500 text-orange-700 bg-white px-8 py-3.5 rounded-xl font-bold text-base hover:bg-orange-50 transition-colors">
            Call {biz.phoneDisplay}
          </TrackedActionLink>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {biz.serviceAreas.map((area) => (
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
