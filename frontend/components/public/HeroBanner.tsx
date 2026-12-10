import { ANALYTICS_EVENTS, resolveBusinessSettings } from '@servicedunia/contracts';
import type { SiteSettings } from '@/lib/api';
import { TrackedActionLink } from '@/components/analytics/TrackedActionLink';

export function HeroBanner({ settings }: { settings?: SiteSettings }) {
  const biz = resolveBusinessSettings(settings);

  return (
    <section className="section-pad bg-gradient-to-b from-[var(--brand-primary-light)] to-white border-b border-[var(--brand-border)]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
        <h1 className="font-extrabold text-[var(--brand-text)] mb-3">
          Laptop, Desktop &amp; Chip-Level Repair in{' '}
          <span className="text-[var(--brand-primary)]">
            {biz.address.city}, {biz.address.district}
          </span>
        </h1>
        <p className="text-[var(--brand-muted)] text-base sm:text-lg max-w-xl mx-auto mb-6">
          Free diagnosis, transparent quotes, data recovery, and dependable IT support.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center mb-5">
          <TrackedActionLink
            eventName={ANALYTICS_EVENTS.WHATSAPP_DIAGNOSIS_CLICK}
            placement="hero"
            targetType="whatsapp"
            href={biz.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-[var(--brand-green)] hover:bg-[var(--brand-green-hover)] px-6 py-3 rounded-lg font-semibold text-base text-white inline-flex items-center justify-center transition-colors"
          >
            WhatsApp Free Diagnosis
          </TrackedActionLink>
          <TrackedActionLink
            eventName={ANALYTICS_EVENTS.PHONE_CALL_CLICK}
            placement="hero"
            targetType="phone"
            href={biz.phoneHref}
            className="inline-flex items-center justify-center border border-[var(--brand-primary)] text-[var(--brand-primary)] bg-white px-6 py-3 rounded-lg font-semibold text-base hover:bg-[var(--brand-primary-light)] transition-colors"
          >
            Call {biz.phoneDisplay}
          </TrackedActionLink>
        </div>
        <p className="text-xs sm:text-sm text-[var(--brand-muted)]">
          Serving {biz.serviceAreas.join(' · ')}
        </p>
      </div>
    </section>
  );
}
