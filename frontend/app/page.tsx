import type { Metadata } from 'next';
import Link from 'next/link';
import { resolveBusinessSettings } from '@servicedunia/contracts';
import { getCategories, getPublicSettings, getServices } from '@/lib/api';
import { buildPageMetadata } from '@/lib/seo';
import { HeroBanner } from '@/components/public/HeroBanner';
import { ServiceCardGrid } from '@/components/public/ServiceCardGrid';
import { WhyChooseUs } from '@/components/public/WhyChooseUs';
import { DiagnosisCtaBanner } from '@/components/public/DiagnosisCtaBanner';

export const metadata: Metadata = buildPageMetadata({
  title: 'ServiceDunia | Laptop, Desktop & Chip-Level Repair in Macherla, Palnadu',
  description:
    'Trusted laptop repair, desktop service, chip-level diagnostics, data recovery & IT support in Macherla, Palnadu. Free diagnosis on WhatsApp.',
  path: '/',
});

export default async function HomePage() {
  const settings = await getPublicSettings();
  const biz = resolveBusinessSettings(settings);
  let services: Awaited<ReturnType<typeof getServices>>['data'] = [];
  let categoriesCount = 0;

  try {
    const [catRes, svcRes] = await Promise.all([getCategories(), getServices('isPopular=true')]);
    categoriesCount = catRes.data.filter((c) => c.navVisible !== false).length;
    services = svcRes.data.filter((s) => s.navVisible !== false);
  } catch {
    // Public API unavailable during static build
  }

  return (
    <>
      <HeroBanner settings={settings} />

      <section className="section-pad bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center section-heading">
            <h2 className="font-extrabold mb-2 text-slate-900">Our Services in {biz.address.city}</h2>
            <p className="text-slate-600 max-w-xl mx-auto text-sm sm:text-base">
              Laptop repair, desktop repair, chip-level service, data recovery, and IT support across {biz.address.district}.
            </p>
          </div>

          <ServiceCardGrid services={services} />

          <div className="text-center mt-7">
            <Link
              href="/services"
              className="text-[var(--brand-primary)] font-semibold hover:underline inline-flex items-center gap-1 text-sm sm:text-base py-2"
            >
              {categoriesCount > 0 ? `Explore all ${categoriesCount} service categories →` : 'View all repair services →'}
            </Link>
          </div>
        </div>
      </section>

      <WhyChooseUs settings={settings} />

      <DiagnosisCtaBanner settings={settings} />
    </>
  );
}
