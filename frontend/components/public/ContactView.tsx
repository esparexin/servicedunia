import Link from 'next/link';
import { ANALYTICS_EVENTS, resolveBusinessSettings } from '@servicedunia/contracts';
import type { SiteSettings } from '@/lib/api';
import { BreadcrumbNav } from '@/components/ui/Card';
import { TrackedActionLink } from '@/components/analytics/TrackedActionLink';

export function ContactView({
  settings,
  breadcrumbs,
}: {
  settings: SiteSettings;
  breadcrumbs: Array<{ label: string; href: string }>;
}) {
  const biz = resolveBusinessSettings(settings);
  const fullAddress = `${biz.address.street}, ${biz.address.city}, ${biz.address.district}, ${biz.address.state} - ${biz.address.postalCode}`;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 section-pad space-y-6">
      <BreadcrumbNav items={breadcrumbs} />

      <div className="space-y-2 max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-green)]">
          {biz.address.city}, {biz.address.district}
        </p>
        <h1 className="font-extrabold text-[var(--brand-text)]">
          Contact <span className="text-gradient">{biz.brandName}</span>
        </h1>
        <p className="text-[var(--brand-muted)] text-sm sm:text-base leading-relaxed">
          Message us on WhatsApp for a free device check and upfront quote, or visit our {biz.address.city} service center.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section
          aria-labelledby="direct-contact-heading"
          className="lg:col-span-7 bg-white border border-[var(--brand-border)] rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5"
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="direct-contact-heading" className="text-lg font-bold text-[var(--brand-text)]">Get in Touch</h2>
              <span className="text-xs font-medium text-[var(--brand-green)]">Free initial diagnosis</span>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <TrackedActionLink
                eventName={ANALYTICS_EVENTS.WHATSAPP_DIAGNOSIS_CLICK}
                placement="contact_page"
                targetType="whatsapp"
                href={biz.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] flex-1 bg-[var(--brand-green)] hover:bg-[var(--brand-green-hover)] text-white px-5 py-2.5 rounded-lg font-semibold text-sm sm:text-base inline-flex items-center justify-center transition-colors"
              >
                WhatsApp Free Diagnosis
              </TrackedActionLink>
              <a
                href={biz.phoneHref}
                className="min-h-[44px] px-5 py-2.5 rounded-lg border border-[var(--brand-border)] hover:border-[var(--brand-primary)] text-[var(--brand-text)] font-semibold text-sm sm:text-base inline-flex items-center justify-center transition-colors"
              >
                Call {biz.whatsappDisplay}
              </a>
            </div>

            <dl className="divide-y divide-[var(--brand-border)] border-t border-[var(--brand-border)] pt-1 text-sm">
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-[var(--brand-muted)] font-medium">WhatsApp &amp; Phone</dt>
                <dd className="font-semibold text-[var(--brand-text)] text-right">
                  <TrackedActionLink
                    eventName={ANALYTICS_EVENTS.WHATSAPP_DIAGNOSIS_CLICK}
                    placement="contact_card"
                    targetType="whatsapp"
                    href={biz.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--brand-primary)] hover:underline"
                  >
                    {biz.whatsappDisplay}
                  </TrackedActionLink>
                </dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-[var(--brand-muted)] font-medium">Email</dt>
                <dd className="font-semibold text-right break-all">
                  <a href={`mailto:${biz.email}`} className="text-[var(--brand-primary)] hover:underline">{biz.email}</a>
                </dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-[var(--brand-muted)] font-medium">Hours</dt>
                <dd className="font-semibold text-[var(--brand-text)] text-right">
                  {biz.openingHours.label} <span className="text-[var(--brand-muted)] font-normal">· Sun Closed</span>
                </dd>
              </div>
            </dl>
          </div>
        </section>

        <section
          aria-labelledby="visit-us-heading"
          className="lg:col-span-5 bg-white border border-[var(--brand-border)] rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4"
        >
          <div className="space-y-3">
            <h2 id="visit-us-heading" className="text-lg font-bold text-[var(--brand-text)]">Visit Our Service Center</h2>
            <p className="text-sm text-[var(--brand-text)] font-medium leading-relaxed">{fullAddress}</p>
            {biz.googleMapsEmbedUrl && (
              <div className="rounded-xl overflow-hidden border border-[var(--brand-border)] aspect-video">
                <iframe
                  title={`${biz.brandName} Google Maps location`}
                  src={biz.googleMapsEmbedUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="w-full h-full border-0"
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[var(--brand-border)]">
            <TrackedActionLink
              eventName={ANALYTICS_EVENTS.GOOGLE_MAPS_CLICK}
              placement="contact_page"
              targetType="google_maps"
              href={biz.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] flex-1 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white px-4 py-2.5 rounded-lg font-semibold text-sm inline-flex items-center justify-center transition-colors"
            >
              Get Directions →
            </TrackedActionLink>
            <Link
              href="/locations/macherla"
              className="min-h-[44px] px-4 py-2.5 rounded-lg border border-[var(--brand-border)] hover:border-[var(--brand-primary)] text-sm font-semibold text-[var(--brand-primary)] inline-flex items-center justify-center transition-colors"
            >
              {biz.address.city} Info
            </Link>
            {biz.googleBusinessProfileUrl && (
              <a
                href={biz.googleBusinessProfileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-[var(--brand-muted)] hover:text-[var(--brand-primary)] hover:underline"
              >
                Google Profile →
              </a>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
