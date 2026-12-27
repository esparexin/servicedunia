import {
  BUSINESS_SETTINGS,
  resolveBrandRepairProfile,
  type BrandRepairProfileDto,
  type DeviceBrandDto,
  type FaqItemDto,
} from '@servicedunia/contracts';

export type BrandRepairProfile = BrandRepairProfileDto;

export function getBrandRepairProfile(brand: DeviceBrandDto): BrandRepairProfile {
  return resolveBrandRepairProfile(brand, BUSINESS_SETTINGS.address.city);
}

export function buildBrandFaqs(brand: DeviceBrandDto): FaqItemDto[] {
  const { city, district, state } = BUSINESS_SETTINGS.address;
  const profile = getBrandRepairProfile(brand);
  const series = (brand.modelFamilies || []).slice(0, 4).map((m) => m.name).join(', ');
  return [
    {
      question: `Which ${brand.name} issues does ServiceDunia repair in ${city}?`,
      answer: `ServiceDunia in ${city}, ${district}, ${state} services ${brand.name}${series ? ` (${series})` : ''} devices for ${profile.commonIssues[0].toLowerCase()}, screens, hinges, keyboards, cooling, and data recovery.`,
    },
    {
      question: `Are ${brand.name} RAM, SSD, and display parts checked for compatibility first?`,
      answer: `Yes. ${profile.modelGuidance} Initial diagnosis is free and you receive a clear written quote before paid work.`,
    },
    {
      question: `Does ${brand.name} hardware repair keep my files safe?`,
      answer: `Yes. Hardware repairs such as screen, battery, fan, hinge, and keyboard swaps do not erase your drive, and dead-device storage extraction is checked safely when needed.`,
    },
  ];
}
