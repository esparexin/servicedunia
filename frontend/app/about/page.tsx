import type { Metadata } from 'next';
import { getCategories, getPublicAbout, getPublicSettings, tryFetchPublicList } from '@/lib/api';
import { pickPrimaryImageUrl } from '@/lib/media';
import { ABOUT_FAQS } from '@/lib/publicFaqs';
import { buildBreadcrumbJsonLd, buildCollectionJsonLd, buildFaqJsonLd, buildLocalBusinessJsonLd, buildPageMetadata } from '@/lib/seo';
import { AboutView } from '@/components/public/AboutView';
import { JsonLdScript } from '@/components/seo/JsonLdScript';

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const [aboutRes, settings] = await Promise.all([getPublicAbout().catch(() => null), getPublicSettings()]);
  return buildPageMetadata({
    title: 'About ServiceDunia — Independent Repair Centre',
    description:
      'Independent laptop, MacBook & PC repair and data recovery in Macherla, Palnadu. Learn how out-of-warranty repair compares to authorised centres.',
    path: '/about',
    ogImage: pickPrimaryImageUrl(aboutRes?.data?.images) || pickPrimaryImageUrl(settings.centerGallery),
  });
}

export default async function AboutPage() {
  const [settings, aboutSettled, catRes] = await Promise.all([
    getPublicSettings(),
    getPublicAbout()
      .then((res) => ({ data: res.data || null, unavailable: false }))
      .catch(() => ({ data: null, unavailable: true })),
    tryFetchPublicList(getCategories),
  ]);

  const unavailable = aboutSettled.unavailable || catRes.unavailable;
  const categories = catRes.data.filter((c) => c.navVisible !== false).slice(0, 4);
  const breadcrumbs = [{ label: 'Home', href: '/' }, { label: 'About Us', href: '/about' }];

  const aboutImages = (aboutSettled.data?.images || []).map((i) => i.secure_url);
  const aboutPageLd = buildCollectionJsonLd({
    name: 'About ServiceDunia',
    description: 'Independent laptop, MacBook, desktop repair & data recovery centre in Macherla, Palnadu.',
    path: '/about',
    imageUrls: aboutImages,
    settings,
    type: 'AboutPage',
  });

  return (
    <>
      <JsonLdScript data={[buildLocalBusinessJsonLd(settings), aboutPageLd, buildBreadcrumbJsonLd(breadcrumbs), buildFaqJsonLd(ABOUT_FAQS)]} />
      <AboutView about={aboutSettled.data} categories={categories} faqs={ABOUT_FAQS} settings={settings} breadcrumbs={breadcrumbs} unavailable={unavailable} />
    </>
  );
}
