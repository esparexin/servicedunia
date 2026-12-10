import type { Metadata } from 'next';
import { ANALYTICS_EVENTS, resolveBusinessSettings } from '@servicedunia/contracts';
import { getPublicSettings } from '@/lib/api';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';
import { BreadcrumbNav } from '@/components/ui/Card';
import { JsonLdScript } from '@/components/seo/JsonLdScript';
import { TrackedActionLink } from '@/components/analytics/TrackedActionLink';

export const metadata: Metadata = buildPageMetadata({
  title: 'Contact Us — ServiceDunia Macherla, Palnadu',
  description: 'Contact ServiceDunia in Macherla, Palnadu on WhatsApp or phone for free device diagnosis and local directions.',
  path: '/contact',
});

export default async function ContactPage() {
  const settings = await getPublicSettings();
  const biz = resolveBusinessSettings(settings);
  const breadcrumbs = [{ label: 'Home', href: '/' }, { label: 'Contact Us', href: '/contact' }];
  const contactItems = [
    { title: 'Address', lines: [`${biz.address.street}, ${biz.address.city}`, `${biz.address.district}, ${biz.address.state} - ${biz.address.postalCode}`] },
    { title: 'Phone / WhatsApp', lines: [biz.phoneDisplay], link: biz.phoneHref },
    { title: 'Email', lines: [biz.email], link: `mailto:${biz.email}` },
    { title: 'Opening Hours', lines: [biz.openingHours.label, 'Sunday: Closed'] },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 section-pad space-y-8">
      <JsonLdScript data={buildBreadcrumbJsonLd(breadcrumbs)} />
      <BreadcrumbNav items={breadcrumbs} />
      <div className="max-w-2xl space-y-2">
        <h1 className="font-extrabold text-[var(--brand-text)]">Contact <span className="text-gradient">Us</span></h1>
        <p className="text-[var(--brand-muted)] text-sm sm:text-base">
          Message us on WhatsApp for a free diagnosis or call our {biz.address.city} service desk.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 max-w-xl">
        <TrackedActionLink eventName={ANALYTICS_EVENTS.WHATSAPP_DIAGNOSIS_CLICK} placement="contact_page" targetType="whatsapp" href={biz.whatsappUrl} target="_blank" rel="noopener noreferrer" className="flex-1 bg-[var(--brand-green)] hover:bg-[var(--brand-green-hover)] text-white py-3 px-6 rounded-lg font-semibold text-center transition-colors text-base">
          WhatsApp Free Diagnosis
        </TrackedActionLink>
        <TrackedActionLink eventName={ANALYTICS_EVENTS.PHONE_CALL_CLICK} placement="contact_page" targetType="phone" href={biz.phoneHref} className="flex-1 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white py-3 px-6 rounded-lg font-semibold text-center transition-colors text-base">
          Call {biz.phoneDisplay}
        </TrackedActionLink>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 border-y border-[var(--brand-border)] py-6">
        {contactItems.map((item) => (
          <div key={item.title} className="space-y-1">
            <h2 className="font-bold text-[var(--brand-text)] text-sm">{item.title}</h2>
            {item.lines.map((line) =>
              item.link ? (
                <a key={line} href={item.link} className="block text-[var(--brand-primary)] hover:underline font-semibold text-sm">
                  {line}
                </a>
              ) : (
                <p key={line} className="text-[var(--brand-muted)] text-sm">{line}</p>
              ),
            )}
          </div>
        ))}
      </div>

      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h2 className="font-bold text-[var(--brand-text)] text-lg">Find Us in {biz.address.city}</h2>
            <p className="text-sm text-[var(--brand-muted)]">{biz.address.street}, {biz.address.city}, {biz.address.district}, {biz.address.state}</p>
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            <TrackedActionLink eventName={ANALYTICS_EVENTS.GOOGLE_MAPS_CLICK} placement="contact_page" targetType="google_maps" href={biz.googleMapsUrl} target="_blank" rel="noopener noreferrer" className="text-[var(--brand-primary)] hover:underline font-semibold">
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
    </div>
  );
}
