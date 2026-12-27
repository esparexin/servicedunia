import type { Metadata } from 'next';
import { getPublicSettings } from '@/lib/api';
import { buildBreadcrumbJsonLd, buildLocalBusinessJsonLd, buildPageMetadata } from '@/lib/seo';
import { ContactView } from '@/components/public/ContactView';
import { JsonLdScript } from '@/components/seo/JsonLdScript';

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  title: 'Contact ServiceDunia — Laptop & Computer Repair in Macherla',
  description:
    'Visit ServiceDunia at Main Road, ICICI Bank Building, NMR Plaza, Macherla or reach us by phone, WhatsApp, or email for laptop & PC repair.',
  path: '/contact',
});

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
