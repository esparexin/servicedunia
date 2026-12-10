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
      <p className="text-white/95 text-sm sm:text-base mb-5 font-medium">{subtitle}</p>
      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <TrackedActionLink eventName={ANALYTICS_EVENTS.WHATSAPP_DIAGNOSIS_CLICK} placement="cta_banner" targetType="whatsapp" href={waHref} target="_blank" rel="noopener noreferrer" className="bg-white text-orange-700 px-7 py-3.5 rounded-xl font-bold text-base hover:shadow-lg transition-all inline-flex items-center justify-center">
          WhatsApp Free Diagnosis
        </TrackedActionLink>
        <TrackedActionLink eventName={ANALYTICS_EVENTS.PHONE_CALL_CLICK} placement="cta_banner" targetType="phone" href={biz.phoneHref} className="border-2 border-white text-white px-7 py-3.5 rounded-xl font-bold text-base hover:bg-white/10 transition-colors flex items-center justify-center gap-2">
          Call {biz.phoneDisplay}
        </TrackedActionLink>
      </div>
    </div>
  );

  if (contained) {
    return <div className="p-6 sm:p-8 gradient-accent rounded-2xl shadow-md">{inner}</div>;
  }

  return <section className="section-pad gradient-accent">{inner}</section>;
}
