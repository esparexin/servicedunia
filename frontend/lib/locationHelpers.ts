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
        question: `Which repair services does ServiceDunia offer in ${area.name}?`,
        answer: `ServiceDunia provides laptop repair, Apple MacBook repair, desktop PC repair, and logical data recovery at our ${hubStreet} repair centre in ${area.name}, ${region}, ${BUSINESS_SETTINGS.address.state}.`,
      },
      {
        question: `Is initial laptop and computer diagnosis free in ${area.name}?`,
        answer: `Yes. Standard bench inspection is free in ${area.name}, and you receive a clear written quote before any paid work starts.`,
      },
      {
        question: `What are ServiceDunia working hours in ${area.name}?`,
        answer: `Our ${area.name} repair centre is open ${BUSINESS_SETTINGS.openingHours.label} and closed on Sundays.`,
      },
    ];
  }
  return [
    {
      question: `Where are devices from ${area.name} repaired?`,
      answer:
        `Customers from ${area.name}${area.mandal ? ` (${area.mandal} mandal)` : ''}, ${region} can bring devices to ` +
        `ServiceDunia's primary repair centre at ${hubStreet}, ${hubCity}, ${BUSINESS_SETTINGS.address.district}, ${BUSINESS_SETTINGS.address.state}.`,
    },
    {
      question: `Can I talk to a technician on WhatsApp before visiting ${hubCity} from ${area.name}?`,
      answer: `Yes. Message ${BUSINESS_SETTINGS.phoneDisplay} on WhatsApp with your device model and symptom first; initial bench diagnosis at ${hubCity} is free with a clear written estimate before repair.`,
    },
    {
      question: `What are the ${hubCity} repair centre hours for ${area.name} visitors?`,
      answer: `Our ${hubCity} workshop is open ${BUSINESS_SETTINGS.openingHours.label} (closed Sundays). Please confirm on WhatsApp before travelling.`,
    },
  ];
}
