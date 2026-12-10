import { ANALYTICS_EVENTS, resolveBusinessSettings } from '@servicedunia/contracts';
import type { SiteSettings } from '@/lib/api';
import { TrackedActionLink } from '@/components/analytics/TrackedActionLink';

export function HeroBanner({ settings }: { settings?: SiteSettings }) {
  const biz = resolveBusinessSettings(settings);

  return (
    <section className="section-pad bg-gradient-to-b from-[#EFF6FF] to-white border-b border-slate-200">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center">
        <p className="text-xs sm:text-sm font-semibold uppercase tracking-wide text-[#2E6F00] mb-3">
          {biz.address.city}, {biz.address.district} — {biz.address.state}
        </p>
        <h1 className="font-extrabold leading-tight mb-3 text-slate-900">
          Laptop, Desktop &amp; Chip-Level Repair in{' '}
          <span className="text-[var(--brand-primary)]">
            {biz.address.city}, {biz.address.district}
          </span>
        </h1>
        <p className="text-slate-600 text-base sm:text-lg max-w-xl mx-auto mb-6">
          Free Diagnosis · Data Recovery · Transparent Quotes · Approved IT Services
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center mb-6">
          <TrackedActionLink
            eventName={ANALYTICS_EVENTS.WHATSAPP_DIAGNOSIS_CLICK}
            placement="hero"
            targetType="whatsapp"
            href={biz.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-[#2E6F00] hover:bg-[#245700] px-7 py-3 rounded-lg font-semibold text-base text-white inline-flex items-center justify-center transition-colors"
          >
            WhatsApp Free Diagnosis
          </TrackedActionLink>
          <TrackedActionLink
            eventName={ANALYTICS_EVENTS.PHONE_CALL_CLICK}
            placement="hero"
            targetType="phone"
            href={biz.phoneHref}
            className="inline-flex items-center justify-center border border-[var(--brand-primary)] text-[var(--brand-primary)] bg-white px-7 py-3 rounded-lg font-semibold text-base hover:bg-[#EFF6FF] transition-colors"
          >
            Call {biz.phoneDisplay}
          </TrackedActionLink>
        </div>
        <p className="text-xs sm:text-sm text-slate-600">
          Serving: {biz.serviceAreas.join(' · ')}
        </p>
      </div>
    </section>
  );
}
