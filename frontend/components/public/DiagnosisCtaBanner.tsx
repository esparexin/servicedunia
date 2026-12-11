import { ANALYTICS_EVENTS, resolveBusinessSettings } from '@servicedunia/contracts';
import type { SiteSettings } from '@/lib/api';
import { TrackedActionLink } from '@/components/analytics/TrackedActionLink';

export function DiagnosisCtaBanner({
  settings,
  title = 'Ready to Fix Your Device?',
  subtitle = 'Message us on WhatsApp for a free device diagnosis and clear quote before repair.',
  contained = false,
}: {
  settings?: SiteSettings;
  title?: string;
  subtitle?: string;
  contained?: boolean;
}) {
  const biz = resolveBusinessSettings(settings);

  const inner = (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
      <h2 className="font-extrabold text-white mb-2">{title}</h2>
      <p className="text-blue-50 text-sm sm:text-base mb-5">{subtitle}</p>
      <div className="inline-flex items-center justify-center gap-3">
        <TrackedActionLink
          eventName={ANALYTICS_EVENTS.WHATSAPP_DIAGNOSIS_CLICK}
          placement="cta_banner"
          targetType="whatsapp"
          href={biz.whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-white text-[var(--brand-green)] px-6 py-3 rounded-lg font-semibold text-base hover:bg-[var(--brand-accent-light)] transition-colors inline-flex items-center justify-center"
        >
          WhatsApp Free Diagnosis
        </TrackedActionLink>
        <span className="text-xs sm:text-sm font-medium text-blue-100 whitespace-nowrap">Quick response</span>
      </div>
    </div>
  );

  if (contained) {
    return <div className="hidden sm:block sd-desktop-cta p-6 sm:p-8 bg-[var(--brand-primary)] rounded-xl">{inner}</div>;
  }

  return <section className="hidden sm:block sd-desktop-cta section-pad bg-[var(--brand-primary)]">{inner}</section>;
}
