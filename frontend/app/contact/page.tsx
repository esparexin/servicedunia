import type { Metadata } from 'next';
import type { FaqItemDto } from '@servicedunia/contracts';
import { getPublicSettings } from '@/lib/api';
import { buildBreadcrumbJsonLd, buildFaqJsonLd, buildLocalBusinessJsonLd, buildPageMetadata } from '@/lib/seo';
import { ContactView } from '@/components/public/ContactView';
import { JsonLdScript } from '@/components/seo/JsonLdScript';

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  title: 'Contact ServiceDunia — Laptop & Computer Repair in Macherla',
  description:
    'Contact ServiceDunia on WhatsApp or visit Main Road, Macherla, Palnadu, Andhra Pradesh for free laptop, MacBook, desktop & data recovery diagnosis.',
  path: '/contact',
});

const CONTACT_FAQS: FaqItemDto[] = [
  {
    question: 'What is the fastest way to reach ServiceDunia in Macherla?',
    answer:
      'Messaging ServiceDunia on WhatsApp is the fastest way. Share your laptop, MacBook, desktop, or drive model along with the issue for a quick response.',
  },
  {
    question: 'What are ServiceDunia working hours in Macherla, Palnadu?',
    answer:
      'Our Macherla service desk is open Monday to Saturday from 9 AM to 7 PM and closed on Sundays.',
  },
  {
    question: 'Do I need an appointment before visiting the Macherla workshop?',
    answer:
      'No appointment is needed. Walk in during working hours on Main Road, Macherla, Palnadu, Andhra Pradesh or message on WhatsApp before visiting.',
  },
  {
    question: 'What details should I send on WhatsApp for a free diagnosis check?',
    answer:
      'Send your device brand and model, the symptom (such as no power, cracked screen, slow boot, or deleted files), and whether it switches on.',
  },
];

export default async function ContactPage() {
  const settings = await getPublicSettings();
  const breadcrumbs = [{ label: 'Home', href: '/' }, { label: 'Contact Us', href: '/contact' }];

  return (
    <>
      <JsonLdScript data={[buildLocalBusinessJsonLd(settings), buildBreadcrumbJsonLd(breadcrumbs), buildFaqJsonLd(CONTACT_FAQS)]} />
      <ContactView faqs={CONTACT_FAQS} settings={settings} breadcrumbs={breadcrumbs} />
    </>
  );
}
