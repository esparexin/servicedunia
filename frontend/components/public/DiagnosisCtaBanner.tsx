import { ANALYTICS_EVENTS, buildWhatsAppUrl, resolveBusinessSettings } from '@servicedunia/contracts';
import type { SiteSettings } from '@/lib/api';
import { TrackedActionLink } from '@/components/analytics/TrackedActionLink';

export function DiagnosisCtaBanner({
  settings,
  title = 'Ready to Fix Your Device?',
  subtitle = 'Message us on WhatsApp or call us directly for a free diagnosis.',
  whatsappMessage,
  contained = false,
}: {
  settings?: SiteSettings;
  title?: string;
  subtitle?: string;
  whatsappMessage?: string;
  contained?: boolean;
}) {
  const biz = resolveBusinessSettings(settings);
  const waHref = whatsappMessage ? buildWhatsAppUrl(whatsappMessage, biz.whatsappNumber) : biz.whatsappUrl;

  const inner = (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
      <h2 className="font-extrabold text-white mb-2">{title}</h2>
      <p className="text-blue-50 text-sm sm:text-base mb-5">{subtitle}</p>
      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <TrackedActionLink eventName={ANALYTICS_EVENTS.WHATSAPP_DIAGNOSIS_CLICK} placement="cta_banner" targetType="whatsapp" href={waHref} target="_blank" rel="noopener noreferrer" className="bg-white text-[var(--brand-green)] px-6 py-3 rounded-lg font-semibold text-base hover:bg-[var(--brand-accent-light)] transition-colors inline-flex items-center justify-center">
          WhatsApp Free Diagnosis
        </TrackedActionLink>
        <TrackedActionLink eventName={ANALYTICS_EVENTS.PHONE_CALL_CLICK} placement="cta_banner" targetType="phone" href={biz.phoneHref} className="border border-white/75 text-white px-6 py-3 rounded-lg font-semibold text-base hover:bg-white/10 transition-colors inline-flex items-center justify-center">
          Call {biz.phoneDisplay}
        </TrackedActionLink>
      </div>
    </div>
  );

  if (contained) {
    return <div className="p-6 sm:p-8 bg-[var(--brand-primary)] rounded-xl">{inner}</div>;
  }

  return <section className="section-pad bg-[var(--brand-primary)]">{inner}</section>;
}
