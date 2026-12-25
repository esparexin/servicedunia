import type { Metadata } from 'next';
import { unstable_noStore as noStore } from 'next/cache';
import Link from 'next/link';
import { resolveBusinessSettings } from '@servicedunia/contracts';
import { getCategories, getPublicSettings, tryFetchPublicList } from '@/lib/api';
import { isBuildPhase } from '@/lib/public-cache';
import { buildPageMetadata } from '@/lib/seo';
import { HeroBanner } from '@/components/public/HeroBanner';
import { CategoryCardGrid } from '@/components/public/CategoryCardGrid';
import { WhyChooseUs } from '@/components/public/WhyChooseUs';
import { DiagnosisCtaBanner } from '@/components/public/DiagnosisCtaBanner';

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  title: 'ServiceDunia | Laptop, MacBook & Desktop Repair in Macherla, Palnadu',
  description:
    'Trusted laptop repair, MacBook repair, desktop service & data recovery in Macherla, Palnadu. Free diagnosis on WhatsApp.',
  path: '/',
});

export default async function HomePage() {
  const settings = await getPublicSettings();
  const biz = resolveBusinessSettings(settings);
  const { data, unavailable } = await tryFetchPublicList(getCategories);
  if (unavailable && !isBuildPhase()) noStore();
  const categories = data.filter((c) => c.navVisible !== false).slice(0, 4);
  const emptyMessage = unavailable
    ? 'Service catalogue is refreshing. Message us on WhatsApp for instant support.'
    : 'No service categories published yet.';

  return (
    <>
      <HeroBanner settings={settings} />

      <section aria-labelledby="home-categories-heading" className="section-pad bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center section-heading">
            <h2 id="home-categories-heading" className="font-extrabold mb-2 text-slate-900">Our Services</h2>
            <p className="text-slate-600 max-w-xl mx-auto text-sm sm:text-base">
              Laptop repair, MacBook repair, desktop servicing, and data recovery in {biz.address.city}, {biz.address.district}.
            </p>
          </div>

          <CategoryCardGrid categories={categories} headingLevel="h3" emptyMessage={emptyMessage} unavailable={unavailable} />

          <div className="text-center mt-7">
            <Link
              href="/services"
              className="text-[var(--brand-primary)] font-semibold hover:underline inline-flex items-center gap-1 text-sm sm:text-base py-2"
            >
              View all repair services →
            </Link>
          </div>
        </div>
      </section>

      <WhyChooseUs settings={settings} />

      <DiagnosisCtaBanner settings={settings} />
    </>
  );
}
