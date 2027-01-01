import type { Metadata } from 'next';
import { unstable_noStore as noStore } from 'next/cache';
import Link from 'next/link';
import { getCategories, getPublicSettings, tryFetchPublicList } from '@/lib/api';
import { pickPrimaryImageUrl } from '@/lib/media';
import { isBuildPhase } from '@/lib/public-cache';
import { buildPageMetadata } from '@/lib/seo';
import { HeroBanner } from '@/components/public/HeroBanner';
import { CategoryCardGrid } from '@/components/public/CategoryCardGrid';
import { WhyChooseUs } from '@/components/public/WhyChooseUs';
import { DiagnosisCtaBanner } from '@/components/public/DiagnosisCtaBanner';

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSettings();
  return buildPageMetadata({
    title: 'ServiceDunia | Independent Laptop, MacBook & PC Repair in Macherla',
    description:
      'Independent laptop, MacBook, desktop repair & data recovery in Macherla, Palnadu. Out-of-warranty diagnostics, board repair & transparent quotes.',
    path: '/',
    ogImage: pickPrimaryImageUrl(settings.heroGallery) || pickPrimaryImageUrl(settings.centerGallery),
  });
}

export default async function HomePage() {
  const settings = await getPublicSettings();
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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="home-categories-heading" className="font-extrabold text-slate-900">Repair Services</h2>
            <Link
              href="/services"
              className="text-[var(--brand-primary)] font-semibold hover:underline text-xs sm:text-sm py-1"
            >
              All services →
            </Link>
          </div>

          <CategoryCardGrid categories={categories} headingLevel="h3" emptyMessage={emptyMessage} unavailable={unavailable} />
        </div>
      </section>

      <WhyChooseUs settings={settings} />

      <DiagnosisCtaBanner settings={settings} />
    </>
  );
}
