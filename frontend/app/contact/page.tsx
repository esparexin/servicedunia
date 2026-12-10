import type { Metadata } from 'next';
import { ANALYTICS_EVENTS, resolveBusinessSettings } from '@servicedunia/contracts';
import { getPublicSettings } from '@/lib/api';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';
import { BreadcrumbNav, SectionCard } from '@/components/ui/Card';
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
    { icon: '📍', title: 'Address', lines: [`${biz.address.street}, ${biz.address.city}`, `${biz.address.district}, ${biz.address.state} - ${biz.address.postalCode}`] },
    { icon: '📞', title: 'Phone / WhatsApp', lines: [biz.phoneDisplay], link: biz.phoneHref },
    { icon: '✉️', title: 'Email', lines: [biz.email], link: `mailto:${biz.email}` },
    { icon: '🕐', title: 'Opening Hours', lines: [biz.openingHours.label, 'Sunday: Closed'] },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 section-pad space-y-6">
      <JsonLdScript data={buildBreadcrumbJsonLd(breadcrumbs)} />
      <BreadcrumbNav items={breadcrumbs} />
      <div className="text-center space-y-2">
        <h1 className="font-extrabold text-blue-900">Contact <span className="text-gradient">Us</span></h1>
        <p className="text-slate-600 text-base font-medium">
          Message us on WhatsApp for a free diagnosis or call our {biz.address.city} service desk.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <TrackedActionLink eventName={ANALYTICS_EVENTS.WHATSAPP_DIAGNOSIS_CLICK} placement="contact_page" targetType="whatsapp" href={biz.whatsappUrl} target="_blank" rel="noopener noreferrer" className="flex-1 bg-[#128C7E] hover:bg-[#0F766E] text-white py-3.5 px-6 rounded-xl font-bold text-center transition-colors shadow-sm text-base">
          WhatsApp Free Diagnosis
        </TrackedActionLink>
        <TrackedActionLink eventName={ANALYTICS_EVENTS.PHONE_CALL_CLICK} placement="contact_page" targetType="phone" href={biz.phoneHref} className="flex-1 gradient-accent text-white py-3.5 px-6 rounded-xl font-bold text-center hover:shadow-md transition-all text-base">
          Call {biz.phoneDisplay}
        </TrackedActionLink>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {contactItems.map((item) => (
          <SectionCard key={item.title} className="flex gap-3">
            <span aria-hidden="true" className="text-2xl flex-shrink-0">{item.icon}</span>
            <div>
              <h2 className="font-bold text-blue-900 text-base mb-1">{item.title}</h2>
              {item.lines.map((line) =>
                item.link ? <a key={line} href={item.link} className="block text-orange-700 hover:text-orange-800 font-semibold text-base">{line}</a> : <p key={line} className="text-slate-600 text-sm font-medium">{line}</p>,
              )}
            </div>
          </SectionCard>
        ))}
      </div>

      <SectionCard className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-blue-900 text-lg">Find Us in {biz.address.city}</h2>
            <p className="text-sm text-slate-600">{biz.address.street}, {biz.address.city}, {biz.address.district}, {biz.address.state}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <TrackedActionLink eventName={ANALYTICS_EVENTS.GOOGLE_MAPS_CLICK} placement="contact_page" targetType="google_maps" href={biz.googleMapsUrl} target="_blank" rel="noopener noreferrer" className="bg-blue-50 text-blue-900 hover:bg-blue-100 border border-blue-200 px-4 py-2.5 rounded-xl text-sm font-bold transition-colors">
              Open in Google Maps →
            </TrackedActionLink>
            {biz.googleBusinessProfileUrl && (
              <a href={biz.googleBusinessProfileUrl} target="_blank" rel="noopener noreferrer" className="bg-slate-100 text-slate-900 hover:bg-slate-200 border border-slate-200 px-4 py-2.5 rounded-xl text-sm font-bold transition-colors">
                Google Business Profile →
              </a>
            )}
          </div>
        </div>
        {biz.googleMapsEmbedUrl && (
          <div className="rounded-xl overflow-hidden border border-slate-200 aspect-video">
            <iframe title={`${biz.brandName} Google Maps location`} src={biz.googleMapsEmbedUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="w-full h-full border-0" />
          </div>
        )}
      </SectionCard>
    </div>
  );
}
