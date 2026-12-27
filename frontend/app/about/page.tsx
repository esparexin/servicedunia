import type { Metadata } from 'next';
import type { FaqItemDto } from '@servicedunia/contracts';
import { getCategories, getPublicAbout, getPublicSettings, tryFetchPublicList } from '@/lib/api';
import { pickPrimaryImageUrl } from '@/lib/media';
import { buildBreadcrumbJsonLd, buildCollectionJsonLd, buildFaqJsonLd, buildLocalBusinessJsonLd, buildPageMetadata } from '@/lib/seo';
import { AboutView } from '@/components/public/AboutView';
import { JsonLdScript } from '@/components/seo/JsonLdScript';

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const [aboutRes, settings] = await Promise.all([getPublicAbout().catch(() => null), getPublicSettings()]);
  return buildPageMetadata({
    title: 'About ServiceDunia — Computer Repair Center in Macherla',
    description:
      'Learn about ServiceDunia in Macherla, Palnadu, Andhra Pradesh — independent laptop, MacBook, desktop repair & data recovery.',
    path: '/about',
    ogImage: pickPrimaryImageUrl(aboutRes?.data?.images) || pickPrimaryImageUrl(settings.centerGallery),
  });
}

const ABOUT_FAQS: FaqItemDto[] = [
  {
    question: 'Where is ServiceDunia located?',
    answer:
      'ServiceDunia operates locally at Main Road, ICICI Bank Building, NMR Plaza in Macherla, Palnadu District, Andhra Pradesh (522426).',
  },
  {
    question: 'Which devices does ServiceDunia service in Macherla, Palnadu?',
    answer:
      'ServiceDunia repairs Windows laptops, Apple MacBook Air and MacBook Pro units, desktop computers, and handles logical data recovery for HDDs, SSDs, USB drives, and SD cards.',
  },
  {
    question: 'How does bench inspection work before repair?',
    answer:
      'Our technicians inspect hardware symptoms at our Macherla service center and provide an itemized written quote before any paid work begins.',
  },
  {
    question: 'How does ServiceDunia protect customer data during repair?',
    answer:
      'Your personal files stay private. Hardware repairs like screens, batteries, fans, and SMPS swaps do not format your drive, and storage recovery runs read-only.',
  },
];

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
    name: 'About ServiceDunia', description: 'Independent laptop, MacBook, desktop repair & data recovery in Macherla, Palnadu.',
    path: '/about', imageUrls: aboutImages, settings, type: 'AboutPage',
  });

  return (
    <>
      <JsonLdScript data={[buildLocalBusinessJsonLd(settings), aboutPageLd, buildBreadcrumbJsonLd(breadcrumbs), buildFaqJsonLd(ABOUT_FAQS)]} />
      <AboutView about={aboutSettled.data} categories={categories} faqs={ABOUT_FAQS} settings={settings} breadcrumbs={breadcrumbs} unavailable={unavailable} />
    </>
  );
}
