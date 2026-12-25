import type { Metadata } from 'next';
import type { FaqItemDto } from '@servicedunia/contracts';
import { getCategories, getPublicAbout, getPublicSettings } from '@/lib/api';
import { buildBreadcrumbJsonLd, buildFaqJsonLd, buildLocalBusinessJsonLd, buildPageMetadata } from '@/lib/seo';
import { AboutView } from '@/components/public/AboutView';
import { JsonLdScript } from '@/components/seo/JsonLdScript';

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  title: 'About ServiceDunia — Computer Repair Center in Macherla',
  description:
    'Learn about ServiceDunia in Macherla, Palnadu, Andhra Pradesh — independent laptop, MacBook, desktop repair & data recovery.',
  path: '/about',
});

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
    question: 'Is initial device inspection free before repair?',
    answer:
      'Yes. Standard physical and bench diagnosis is free at our Macherla service center, and you receive an itemized written quote before any paid work begins.',
  },
  {
    question: 'How does ServiceDunia protect customer data during repair?',
    answer:
      'Your personal files stay private. Hardware repairs like screens, batteries, fans, and SMPS swaps do not format your drive, and storage recovery runs read-only.',
  },
];

export default async function AboutPage() {
  let unavailable = false;
  const [settings, aboutRes, catRes] = await Promise.all([
    getPublicSettings(),
    getPublicAbout().catch(() => { unavailable = true; return null; }),
    getCategories().catch(() => { unavailable = true; return { data: [] }; }),
  ]);

  const categories = (catRes.data || []).filter((c) => c.navVisible !== false).slice(0, 4);
  const breadcrumbs = [{ label: 'Home', href: '/' }, { label: 'About Us', href: '/about' }];

  return (
    <>
      <JsonLdScript data={[buildLocalBusinessJsonLd(settings), buildBreadcrumbJsonLd(breadcrumbs), buildFaqJsonLd(ABOUT_FAQS)]} />
      <AboutView about={aboutRes?.data || null} categories={categories} faqs={ABOUT_FAQS} settings={settings} breadcrumbs={breadcrumbs} unavailable={unavailable} />
    </>
  );
}
