import type { Metadata } from 'next';
import { getPublicSettings } from '@/lib/api';
import { pickPrimaryImageUrl } from '@/lib/media';
import { buildBreadcrumbJsonLd, buildLocalBusinessJsonLd, buildPageMetadata } from '@/lib/seo';
import { ContactView } from '@/components/public/ContactView';
import { JsonLdScript } from '@/components/seo/JsonLdScript';

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSettings();
  return buildPageMetadata({
    title: 'Contact ServiceDunia — Laptop & Computer Repair in Macherla',
    description:
      'Visit ServiceDunia at Main Road, ICICI Bank Building, NMR Plaza, Macherla or reach us by phone, WhatsApp, or email for laptop & PC repair.',
    path: '/contact',
    ogImage: pickPrimaryImageUrl(settings.centerGallery) || pickPrimaryImageUrl(settings.heroGallery),
  });
}

export default async function ContactPage() {
  const settings = await getPublicSettings();
  const breadcrumbs = [{ label: 'Home', href: '/' }, { label: 'Contact Us', href: '/contact' }];

  return (
    <>
      <JsonLdScript data={[buildLocalBusinessJsonLd(settings), buildBreadcrumbJsonLd(breadcrumbs)]} />
      <ContactView settings={settings} breadcrumbs={breadcrumbs} />
    </>
  );
}
