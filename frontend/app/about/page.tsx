import type { Metadata } from 'next';
import { resolveBusinessSettings } from '@servicedunia/contracts';
import { getPublicAbout, getPublicSettings, resolveAssetUrl } from '@/lib/api';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';
import { BreadcrumbNav } from '@/components/ui/Card';
import { DiagnosisCtaBanner } from '@/components/public/DiagnosisCtaBanner';
import { JsonLdScript } from '@/components/seo/JsonLdScript';

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  title: 'About ServiceDunia — Laptop & Computer Repair in Macherla',
  description: 'Learn about ServiceDunia in Macherla, Palnadu — laptop repair, desktop service, MacBook repair, and data recovery.',
  path: '/about',
});

const CAPABILITIES = [
  'Laptop Hardware & Screen Repair',
  'Desktop Troubleshooting, Upgrades & Service',
  'MacBook Diagnostics & Parts Support',
  'Data Recovery & Storage Solutions',
  'OS, Drivers & Performance Optimization',
  'WhatsApp-First Free Device Diagnosis',
];

export default async function AboutPage() {
  const settings = await getPublicSettings();
  const biz = resolveBusinessSettings(settings);
  const breadcrumbs = [{ label: 'Home', href: '/' }, { label: 'About Us', href: '/about' }];
  let about: Awaited<ReturnType<typeof getPublicAbout>>['data'] | null = null;
  try { about = (await getPublicAbout()).data; } catch { /* fallback */ }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 section-pad space-y-8">
      <JsonLdScript data={buildBreadcrumbJsonLd(breadcrumbs)} />
      <BreadcrumbNav items={breadcrumbs} />
      <div className="max-w-2xl space-y-2">
        <h1 className="font-extrabold text-[var(--brand-text)]">About <span className="text-gradient">{biz.brandName}</span></h1>
        <p className="text-[var(--brand-muted)] text-sm sm:text-base">
          {about?.serviceArea || `Serving ${biz.address.city}, ${biz.address.district}, ${biz.address.state}`}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start border-t border-[var(--brand-border)] pt-6">
        <div className="space-y-3">
          <h2 className="text-xl font-bold text-[var(--brand-text)]">Our Story &amp; Local Focus</h2>
          <p className="text-[var(--brand-muted)] text-sm sm:text-base leading-relaxed">
            {about?.description || `${biz.brandName} is an independent computer repair workshop in ${biz.address.city}, ${biz.address.district}, providing diagnostics and service for laptops, desktops, MacBooks, and data storage devices.`}
          </p>
        </div>
        {about?.image ? (
          <img src={resolveAssetUrl(about.image)} alt={`${biz.brandName} service center in ${biz.address.city}`} className="w-full max-h-64 object-cover rounded-xl" />
        ) : (
          <div className="space-y-2">
            <h2 className="text-lg font-bold text-[var(--brand-text)]">Service Capabilities</h2>
            <ul className="space-y-1.5 text-sm text-[var(--brand-muted)] list-disc pl-5">
              {CAPABILITIES.map((cap) => (
                <li key={cap}>{cap}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {(about?.mission || about?.vision) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 border-t border-[var(--brand-border)] pt-6">
          {about.mission && <div><h2 className="text-lg font-bold text-[var(--brand-text)] mb-1.5">Our Mission</h2><p className="text-[var(--brand-muted)] text-sm sm:text-base">{about.mission}</p></div>}
          {about.vision && <div><h2 className="text-lg font-bold text-[var(--brand-text)] mb-1.5">Our Vision</h2><p className="text-[var(--brand-muted)] text-sm sm:text-base">{about.vision}</p></div>}
        </div>
      )}

      <DiagnosisCtaBanner settings={settings} contained />
    </div>
  );
}
