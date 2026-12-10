import type { Metadata } from 'next';
import { resolveBusinessSettings } from '@servicedunia/contracts';
import { getPublicAbout, getPublicSettings, resolveAssetUrl } from '@/lib/api';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';
import { BreadcrumbNav, SectionCard } from '@/components/ui/Card';
import { DiagnosisCtaBanner } from '@/components/public/DiagnosisCtaBanner';
import { JsonLdScript } from '@/components/seo/JsonLdScript';

export const metadata: Metadata = buildPageMetadata({
  title: 'About ServiceDunia — Laptop & IT Repair Experts in Macherla',
  description: 'Learn about ServiceDunia in Macherla, Palnadu — laptop repair, desktop service, chip-level repair, data recovery, and IT support.',
  path: '/about',
});

const CAPABILITIES = [
  'Laptop Hardware & Screen Repair',
  'Desktop Assembly, Upgrades & Service',
  'Chip-Level Motherboard Diagnostics',
  'Data Recovery & Storage Solutions',
  'OS, Drivers & Business IT Support',
  'WhatsApp-First Free Device Diagnosis',
];

export default async function AboutPage() {
  const settings = await getPublicSettings();
  const biz = resolveBusinessSettings(settings);
  const breadcrumbs = [{ label: 'Home', href: '/' }, { label: 'About Us', href: '/about' }];
  let about: Awaited<ReturnType<typeof getPublicAbout>>['data'] | null = null;
  try { about = (await getPublicAbout()).data; } catch { /* fallback */ }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 section-pad space-y-8">
      <JsonLdScript data={buildBreadcrumbJsonLd(breadcrumbs)} />
      <BreadcrumbNav items={breadcrumbs} />
      <div className="text-center space-y-2">
        <h1 className="font-extrabold text-blue-900">About <span className="text-gradient">{biz.brandName}</span></h1>
        <p className="text-slate-600 text-sm sm:text-base max-w-2xl mx-auto">
          {about?.serviceArea || `Serving ${biz.address.city}, ${biz.address.district}, ${biz.address.state}`}
        </p>
      </div>

      <SectionCard className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
        <div className="space-y-3">
          <h2 className="text-xl font-bold text-blue-900">Our Story &amp; Local Focus</h2>
          <p className="text-slate-700 text-sm sm:text-base leading-relaxed">
            {about?.description || `${biz.brandName} provides honest, component-level laptop repair, desktop service, data recovery, and practical IT support in ${biz.address.city}, ${biz.address.district}.`}
          </p>
        </div>
        {about?.image ? (
          <img src={resolveAssetUrl(about.image)} alt={`${biz.brandName} service center in ${biz.address.city}`} className="w-full max-h-64 object-cover rounded-xl border border-blue-100" />
        ) : (
          <div className="bg-blue-50 border border-blue-100 rounded-xl p-5 space-y-2">
            <h3 className="font-bold text-blue-900 text-base">Service Capabilities</h3>
            <ul className="space-y-1.5 text-sm text-slate-700">
              {CAPABILITIES.map((cap) => (
                <li key={cap} className="flex items-center gap-2"><span aria-hidden="true" className="text-orange-600 font-bold">✓</span><span>{cap}</span></li>
              ))}
            </ul>
          </div>
        )}
      </SectionCard>

      {(about?.mission || about?.vision) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {about.mission && <SectionCard><h2 className="text-lg font-bold text-blue-900 mb-2">Our Mission</h2><p className="text-slate-600 text-sm sm:text-base">{about.mission}</p></SectionCard>}
          {about.vision && <SectionCard><h2 className="text-lg font-bold text-blue-900 mb-2">Our Vision</h2><p className="text-slate-600 text-sm sm:text-base">{about.vision}</p></SectionCard>}
        </div>
      )}

      <DiagnosisCtaBanner settings={settings} contained />
    </div>
  );
}
