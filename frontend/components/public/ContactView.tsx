import { ANALYTICS_EVENTS, resolveBusinessSettings } from '@servicedunia/contracts';
import { resolveAssetUrl, type SiteSettings } from '@/lib/api';
import { resolveGalleryImages } from '@/lib/media';
import { BreadcrumbNav } from '@/components/ui/Card';
import { TrackedActionLink } from '@/components/analytics/TrackedActionLink';
import { ImageGallery } from './ImageGallery';
import { MapEmbedFrame } from './MapEmbedFrame';

type IconKind = 'phone' | 'whatsapp' | 'mail' | 'clock' | 'pin' | 'directions';

const ICON_PATHS: Record<IconKind, string> = {
  phone:
    'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6' +
    'A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72' +
    'c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27' +
    'a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92Z',
  whatsapp: 'M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z',
  mail: 'M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2Zm18 2-10 7L2 6',
  clock: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 4v6l4 2',
  pin: 'M12 21s-7-5.33-7-11a7 7 0 1 1 14 0c0 5.67-7 11-7 11Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  directions: 'm3 11 18-8-8 18-2-8-8-2Z',
};

function ContactIcon({ kind, className = 'w-4 h-4' }: { kind: IconKind; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`} aria-hidden="true">
      <path d={ICON_PATHS[kind]} />
    </svg>
  );
}

function ContactRowShell({ icon, tone, label, value, valueClass = 'text-[var(--brand-text)]' }: { icon: IconKind; tone: string; label: string; value: string; valueClass?: string }) {
  return (
    <>
      <span className={`w-9 h-9 rounded-lg inline-flex items-center justify-center shrink-0 ${tone}`}>
        <ContactIcon kind={icon} />
      </span>
      <span className="min-w-0">
        <span className="block text-xs font-medium text-[var(--brand-muted)]">{label}</span>
        <span className={`block text-sm font-semibold break-words ${valueClass}`}>{value}</span>
      </span>
    </>
  );
}

/** Compact, mobile-first Contact Us layout backed by centralized @servicedunia/contracts SSOT. */
export function ContactView({ settings, breadcrumbs }: { settings: SiteSettings; breadcrumbs: Array<{ label: string; href: string }> }) {
  const biz = resolveBusinessSettings(settings);
  const centerImages = resolveGalleryImages({
    images: settings.centerGallery,
    fallbackAlt: `${biz.brandName} service center in ${biz.address.city}, ${biz.address.district}`,
    resolveUrl: resolveAssetUrl,
  });
  const fullAddress = `${biz.address.street}, ${biz.address.city}, ${biz.address.district}, ${biz.address.state} - ${biz.address.postalCode}`;
  const blueTone = 'bg-[var(--brand-primary-light)] text-[var(--brand-secondary)]';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 pb-20 sm:py-10 space-y-6">
      <BreadcrumbNav items={breadcrumbs} />

      <header className="space-y-1.5 max-w-2xl">
        <h1 className="font-extrabold text-[var(--brand-text)]">
          Contact <span className="text-[var(--brand-secondary)]">{biz.brandName}</span>
        </h1>
        <p className="text-sm sm:text-base text-[var(--brand-muted)]">
          Visit our {biz.address.city} service center or reach us by phone, WhatsApp, or email.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start border-t border-[var(--brand-border)] pt-6">
        <section aria-labelledby="visit-us-heading" className="order-1 lg:order-2 lg:col-span-7 space-y-3.5">
          <div className="space-y-1.5">
            <h2 id="visit-us-heading" className="text-lg font-bold text-[var(--brand-text)]">Visit Our Service Center</h2>
            <p className="flex items-start gap-2 text-sm text-[var(--brand-muted)] leading-relaxed">
              <span className="mt-0.5 text-[var(--brand-secondary)]"><ContactIcon kind="pin" /></span>
              <span>{fullAddress}</span>
            </p>
          </div>

          <MapEmbedFrame
            title={`${biz.brandName} Google Business Profile map`}
            embedUrl={biz.googleMapsEmbedUrl}
            fallbackAddress={fullAddress}
            directionsUrl={biz.googleMapsUrl}
          />
          {centerImages.length > 0 && (
            <ImageGallery images={centerImages} label={`${biz.brandName} ${biz.address.city} Service Center`} aspect="feature" sizes="(max-width: 1024px) 100vw, 560px" />
          )}

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
            <TrackedActionLink
              eventName={ANALYTICS_EVENTS.GOOGLE_MAPS_CLICK}
              placement="contact_page"
              targetType="google_maps"
              href={biz.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] w-full sm:w-auto bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white px-5 py-2.5 rounded-lg font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <ContactIcon kind="directions" />
              <span>Get Directions</span>
            </TrackedActionLink>
            {biz.googleBusinessProfileUrl && (
              <a href={biz.googleBusinessProfileUrl} target="_blank" rel="noopener noreferrer" className="min-h-[44px] inline-flex items-center justify-center sm:justify-start px-2 text-sm font-semibold text-[var(--brand-primary)] hover:underline">
                View Google Business Profile →
              </a>
            )}
          </div>
        </section>

        <section aria-labelledby="contact-details-heading" className="order-2 lg:order-1 lg:col-span-5 space-y-2">
          <h2 id="contact-details-heading" className="text-lg font-bold text-[var(--brand-text)] pb-1">Contact Details</h2>
          <ul className="divide-y divide-[var(--brand-border)] border-y border-[var(--brand-border)]">
            <li>
              <TrackedActionLink
                eventName={ANALYTICS_EVENTS.PHONE_CALL_CLICK}
                placement="contact_card"
                targetType="phone"
                href={biz.phoneHref}
                className="min-h-[44px] py-3.5 flex items-center gap-3.5 group"
              >
                <ContactRowShell icon="phone" tone={blueTone} label="Phone" value={biz.phoneDisplay} valueClass="text-[var(--brand-text)] group-hover:text-[var(--brand-primary)]" />
              </TrackedActionLink>
            </li>
            <li className="hidden sm:block">
              <TrackedActionLink
                eventName={ANALYTICS_EVENTS.WHATSAPP_DIAGNOSIS_CLICK}
                placement="contact_card"
                targetType="whatsapp"
                href={biz.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] py-3.5 flex items-center gap-3.5 group"
              >
                <ContactRowShell icon="whatsapp" tone="bg-[var(--brand-accent-light)] text-[var(--brand-green-accent)]" label="WhatsApp" value={`${biz.whatsappDisplay} →`} valueClass="text-[var(--brand-green)] group-hover:underline" />
              </TrackedActionLink>
            </li>
            <li>
              <a href={`mailto:${biz.email}`} className="min-h-[44px] py-3.5 flex items-center gap-3.5 group">
                <ContactRowShell icon="mail" tone={blueTone} label="Email" value={biz.email} valueClass="text-[var(--brand-text)] group-hover:text-[var(--brand-primary)] break-all" />
              </a>
            </li>
            <li className="py-3.5 flex items-center gap-3.5">
              <ContactRowShell icon="clock" tone="bg-slate-100 text-[var(--brand-muted)]" label="Hours" value={biz.openingHours.label} />
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
