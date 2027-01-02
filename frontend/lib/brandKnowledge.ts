import {
  BUSINESS_SETTINGS,
  resolveBrandRepairProfile,
  type BrandRepairProfileDto,
  type DeviceBrandDto,
  type FaqItemDto,
} from '@servicedunia/contracts';
import { getBrandOfficialSupport } from './brandMetadata';

export type BrandRepairProfile = BrandRepairProfileDto;

export function getBrandRepairProfile(brand: DeviceBrandDto): BrandRepairProfile {
  return resolveBrandRepairProfile(
    brand,
    BUSINESS_SETTINGS.address.city,
    getBrandOfficialSupport(brand).isCctvBrand,
  );
}

export function buildBrandFaqs(brand: DeviceBrandDto): FaqItemDto[] {
  const { city, district, state } = BUSINESS_SETTINGS.address;
  const profile = getBrandRepairProfile(brand);
  const support = getBrandOfficialSupport(brand);
  const series = (brand.modelFamilies || []).slice(0, 4).map((m) => m.name).join(', ');

  if (support.isCctvBrand) {
    return [
      {
        question: `Is ServiceDunia an authorised ${brand.name} CCTV dealer or service centre?`,
        answer:
          `No. ServiceDunia is an independent sales, installation, and repair provider in ${city}, ${district}, ${state}—not an authorised ${brand.name} dealer or service centre. ` +
          `Active manufacturer hardware warranty claims follow official ${brand.name} invoice and brand policy terms.`,
      },
      {
        question: `Which ${brand.name} CCTV services and products can I enquire about in ${city}?`,
        answer: `We handle ${brand.name} Analog HD, IP/PoE, and Wi-Fi camera installations, DVR/NVR repairs, surveillance HDD checks, mobile remote viewing, AMC maintenance, and Smart Quote product enquiries.`,
      },
      {
        question: `Can ${brand.name} cameras be combined with generic accessories in a Smart Quote?`,
        answer: `Yes. Standard 12V SMPS supplies, BNC/DC connectors, coaxial/Cat6 cables, PVC boxes, and DVR racks are compatible across ${brand.name} setups without brand lock-in.`,
      },
    ];
  }

  if (support.isStorageBrand) {
    return [
      {
        question: `Is ServiceDunia an authorised ${brand.name} service centre?`,
        answer:
          `No. ServiceDunia is an independent computer repair and data recovery centre in ${city}, ${district}` +
          `—not affiliated with ${brand.name}. We perform read-only data recovery checks before you submit a drive for official warranty replacement.`,
      },
      {
        question: `Will ${brand.name} warranty replacement recover my lost photos or Tally data?`,
        answer: `No. Manufacturer warranty replacements normally swap or erase the failed drive without recovering files. Check data readability with us first if the files matter.`,
      },
      {
        question: `Can data be recovered from a damaged or undetected ${brand.name} drive?`,
        answer: `Logical corruption, accidental deletion, and readable failing drives can often be imaged read-only. Severe mechanical clicking or SSD TRIM erasure limits are explained honestly after free initial inspection.`,
      },
    ];
  }

  const issueSummary = (profile.commonIssues || []).slice(0, 2).map((item) => item.toLowerCase()).join(', ') || 'hardware diagnostics, component replacement';
  return [
    {
      question: `Is ServiceDunia an authorised ${brand.name} service centre in ${city}?`,
      answer:
        `No. ServiceDunia is an independent repair centre in ${city}, ${district}, ${state}—not an authorised ${brand.name} service centre or partner. ` +
        `For active in-warranty claims, use official ${brand.name} support first; for out-of-warranty devices, we offer transparent independent diagnostics and repair.`,
    },
    {
      question: `Which ${brand.name} issues does ServiceDunia inspect in ${city}?`,
      answer: `ServiceDunia services ${brand.name}${series ? ` (${series})` : ''} for ${issueSummary}, and data preservation.`,
    },
    {
      question: `What if my ${brand.name} warranty expired or full board replacement was recommended?`,
      answer:
        'After free bench inspection, we check whether localized component-level repair (such as a power rail, port, hinge, fan, or SSD fault) ' +
        'is feasible instead of full board replacement, and share an itemized written quote before work begins.',
    },
    {
      question: `Are ${brand.name} parts checked for compatibility and does hardware repair keep files safe?`,
      answer: `Yes. ${profile.modelGuidance} Standard hardware repairs do not format your drive, and dead-device storage extraction is checked safely when needed.`,
    },
  ];
}
