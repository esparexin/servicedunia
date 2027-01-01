import { BUSINESS_SETTINGS, CONTENT_STATUS, type FaqItemDto, type ServiceAreaDto } from '@servicedunia/contracts';
import type { SiteSettings } from './api';

export function findPublishedArea(
  settings: SiteSettings,
  slug: string,
): { area: ServiceAreaDto | null; matchedAlias: boolean } {
  const clean = slug.trim().toLowerCase();
  const published = (settings.serviceAreas || []).filter((a) => a.status === CONTENT_STATUS.PUBLISHED);
  const exact = published.find((a) => a.slug === clean);
  if (exact) return { area: exact, matchedAlias: false };
  const byAlias = published.find((a) =>
    (a.aliases || []).some((al) => al.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') === clean),
  );
  return { area: byAlias || null, matchedAlias: Boolean(byAlias) };
}

export function buildLocationFaqs(area: ServiceAreaDto): FaqItemDto[] {
  const hubCity = BUSINESS_SETTINGS.address.city;
  const hubStreet = BUSINESS_SETTINGS.address.street;
  const region = area.district || BUSINESS_SETTINGS.address.district;
  if (area.isPrimary) {
    return [
      {
        question: `Is ServiceDunia an authorised service centre in ${area.name}?`,
        answer:
          `No. ServiceDunia is an independent computer repair and data recovery centre at ${hubStreet}, ${area.name}, ${region}` +
          '—not a manufacturer-authorised service centre. For active brand warranty claims, contact official brand support first; ' +
          'for out-of-warranty devices, we provide free initial bench diagnosis.',
      },
      {
        question: `Which devices does ServiceDunia repair in ${area.name}, ${region}?`,
        answer: `ServiceDunia provides out-of-warranty Windows laptop repair (Dell, HP, Lenovo, Asus, Acer, MSI), Apple MacBook Air/Pro repair, desktop PC servicing, motherboard diagnostics, and HDD/SSD data recovery in ${area.name}.`,
      },
      {
        question: `Can a laptop motherboard or dead hard drive be inspected before replacement?`,
        answer: `Yes. We inspect whether localized motherboard repair is safe instead of full board replacement, and we check read-only HDD/SSD data recovery before you opt for drive replacement.`,
      },
      {
        question: `What are ServiceDunia working hours in ${area.name}?`,
        answer: `Our ${area.name} repair centre is open ${BUSINESS_SETTINGS.openingHours.label} (closed Sundays), with transparent written quotes before any paid work starts.`,
      },
    ];
  }
  return [
    {
      question: `Where are devices from ${area.name} repaired?`,
      answer:
        `Customers from ${area.name}${area.mandal ? ` (${area.mandal} mandal)` : ''}, ${region} can bring devices to ` +
        `ServiceDunia's independent repair centre at ${hubStreet}, ${hubCity}, ${BUSINESS_SETTINGS.address.district}, ${BUSINESS_SETTINGS.address.state}.`,
    },
    {
      question: `Can I talk to a technician on WhatsApp before visiting ${hubCity} from ${area.name}?`,
      answer: `Yes. Message ${BUSINESS_SETTINGS.phoneDisplay} on WhatsApp with your device model and symptom first; initial bench diagnosis at ${hubCity} is free with a clear written estimate before repair.`,
    },
    {
      question: `Are out-of-warranty laptops, MacBooks, and data recovery handled for ${area.name} visitors?`,
      answer: `Yes. We handle out-of-warranty Dell, HP, Lenovo, Asus, Acer, MSI, and Apple MacBook diagnostics, motherboard checks, and read-only HDD/SSD data recovery at our ${hubCity} workshop.`,
    },
    {
      question: `What are the ${hubCity} repair centre hours for ${area.name} visitors?`,
      answer: `Our ${hubCity} workshop is open ${BUSINESS_SETTINGS.openingHours.label} (closed Sundays). Please confirm on WhatsApp before travelling.`,
    },
  ];
}
