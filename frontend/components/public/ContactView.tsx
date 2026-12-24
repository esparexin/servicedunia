import Link from 'next/link';
import { ANALYTICS_EVENTS, resolveBusinessSettings, type FaqItemDto } from '@servicedunia/contracts';
import type { SiteSettings } from '@/lib/api';
import { BreadcrumbNav } from '@/components/ui/Card';
import { TrackedActionLink } from '@/components/analytics/TrackedActionLink';
import { FaqSection } from '@/components/public/FaqSection';

export function ContactView({
  faqs,
  settings,
  breadcrumbs,
}: {
  faqs: FaqItemDto[];
  settings: SiteSettings;
  breadcrumbs: Array<{ label: string; href: string }>;
}) {
  const biz = resolveBusinessSettings(settings);
  const fullAddress = `${biz.address.street}, ${biz.address.city}, ${biz.address.district}, ${biz.address.state} - ${biz.address.postalCode}`;

  const contactCards = [
    {
      title: 'Workshop Address',
      primary: `${biz.address.street}, ${biz.address.city}`,
      secondary: `${biz.address.district}, ${biz.address.state} - ${biz.address.postalCode}`,
      linkHref: '/locations/macherla',
      linkLabel: `Explore ${biz.address.city} desk →`,
    },
    {
      title: 'WhatsApp Desk',
      primary: biz.whatsappDisplay,
      secondary: 'Quick message for initial fault check',
      linkHref: biz.whatsappUrl,
      linkLabel: 'Message on WhatsApp →',
      external: true,
    },
    {
      title: 'Email Support',
      primary: biz.email,
      secondary: 'Written quotes and inquiry replies',
      linkHref: `mailto:${biz.email}`,
      linkLabel: 'Send email →',
    },
    {
      title: 'Opening Hours',
      primary: biz.openingHours.label,
      secondary: 'Sunday: Closed',
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 section-pad space-y-6 sm:space-y-8">
      <BreadcrumbNav items={breadcrumbs} />

      <section className="bg-white border border-[var(--brand-border)] rounded-2xl p-5 sm:p-7 space-y-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand-green)]">
          Service Desk · {biz.address.city}, {biz.address.district}
        </p>
        <h1 className="font-extrabold text-[var(--brand-text)]">
          Contact <span className="text-gradient">{biz.brandName}</span>
        </h1>
        <p className="text-[var(--brand-muted)] text-sm sm:text-base max-w-2xl leading-relaxed">
          Message us on WhatsApp with your laptop, MacBook, desktop, or storage issue for a free initial diagnosis, or visit our {biz.address.city} workshop during working hours.
        </p>
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
          <TrackedActionLink
            eventName={ANALYTICS_EVENTS.WHATSAPP_DIAGNOSIS_CLICK}
            placement="contact_page"
            targetType="whatsapp"
            href={biz.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] w-full sm:w-auto bg-[var(--brand-green)] hover:bg-[var(--brand-green-hover)] text-white py-3 px-6 rounded-lg font-semibold text-center transition-colors text-sm sm:text-base inline-flex items-center justify-center"
          >
            WhatsApp Free Diagnosis
          </TrackedActionLink>
          <span className="hidden sm:inline text-xs sm:text-sm font-medium text-[var(--brand-muted)]">Quick response</span>
        </div>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {contactCards.map((card) => (
          <section key={card.title} className="bg-white border border-[var(--brand-border)] rounded-xl p-4 sm:p-5 flex flex-col gap-1.5 min-w-0">
            <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--brand-muted)]">{card.title}</h2>
            <p className="font-bold text-[var(--brand-text)] text-sm sm:text-base break-words">{card.primary}</p>
            <p className="text-xs text-[var(--brand-muted)] leading-snug">{card.secondary}</p>
            {card.linkHref && card.linkLabel && (
              card.external ? (
                <TrackedActionLink
                  eventName={ANALYTICS_EVENTS.WHATSAPP_DIAGNOSIS_CLICK}
                  placement="contact_card"
                  targetType="whatsapp"
                  href={card.linkHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-[var(--brand-primary)] hover:underline mt-auto pt-2"
                >
                  {card.linkLabel}
                </TrackedActionLink>
              ) : (
                <Link href={card.linkHref} className="text-xs font-semibold text-[var(--brand-primary)] hover:underline mt-auto pt-2">
                  {card.linkLabel}
                </Link>
              )
            )}
          </section>
        ))}
      </div>

      <section className="bg-white border border-[var(--brand-border)] rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h2 className="font-bold text-[var(--brand-text)] text-lg">Find Us in {biz.address.city}</h2>
            <p className="text-sm text-[var(--brand-muted)]">{fullAddress}</p>
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            <TrackedActionLink
              eventName={ANALYTICS_EVENTS.GOOGLE_MAPS_CLICK}
              placement="contact_page"
              targetType="google_maps"
              href={biz.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--brand-primary)] hover:underline font-semibold"
            >
              Open in Google Maps →
            </TrackedActionLink>
            {biz.googleBusinessProfileUrl && (
              <a href={biz.googleBusinessProfileUrl} target="_blank" rel="noopener noreferrer" className="text-[var(--brand-muted)] hover:text-[var(--brand-primary)] hover:underline font-semibold">
                Google Business Profile →
              </a>
            )}
          </div>
        </div>
        {biz.googleMapsEmbedUrl && (
          <div className="rounded-xl overflow-hidden border border-[var(--brand-border)] aspect-video max-w-4xl">
            <iframe title={`${biz.brandName} Google Maps location`} src={biz.googleMapsEmbedUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="w-full h-full border-0" />
          </div>
        )}
      </section>

      <FaqSection items={faqs} />
    </div>
  );
}
