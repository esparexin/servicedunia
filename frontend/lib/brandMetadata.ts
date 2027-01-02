import { BUSINESS_SETTINGS, QUOTE_CANONICAL_BRANDS, SEO_LIMITS, type DeviceBrandDto } from '@servicedunia/contracts';

export interface BrandSeoProfile {
  title: string;
  description: string;
  officialSupportUrl?: string;
  officialSupportLabel?: string;
  isStorageBrand?: boolean;
  isPrinterBrand?: boolean;
  isCctvBrand?: boolean;
}

const TEMPLATE_SUFFIX_LEN = ` | ${BUSINESS_SETTINGS.brandName}`.length;
const MAX_RAW_BRAND_TITLE = SEO_LIMITS.TITLE_MAX - TEMPLATE_SUFFIX_LEN;

const BRAND_SEO_MAP: Record<string, BrandSeoProfile> = {
  apple: {
    title: 'Apple MacBook Repair & Service in Macherla',
    description:
      'Independent MacBook Air, MacBook Pro & iMac repair in Macherla. Out-of-warranty logic board, screen, battery & data recovery options + official Apple links.',
    officialSupportUrl: 'https://support.apple.com/en-in/repair',
    officialSupportLabel: 'Official Apple Support & Authorised Repair Locator',
  },
  dell: {
    title: 'Dell Laptop Repair & Independent Service Macherla',
    description:
      'Independent Dell Inspiron, Latitude, Vostro & XPS laptop repair in Macherla. Screen, hinge, motherboard diagnostics, data recovery & official Dell support links.',
    officialSupportUrl: 'https://www.dell.com/support/home/en-in',
    officialSupportLabel: 'Official Dell India Support & Service Locator',
  },
  alienware: {
    title: 'Alienware Laptop Repair in Macherla, Palnadu',
    description:
      'Independent Alienware gaming laptop cooling, power rail, display & data recovery diagnostics in Macherla, Palnadu, plus official Dell support links.',
    officialSupportUrl: 'https://www.dell.com/support/home/en-in',
    officialSupportLabel: 'Official Dell & Alienware Support Locator',
  },
  hp: {
    title: 'HP Laptop Repair & Independent Service Macherla',
    description:
      'Independent HP Pavilion, EliteBook, ProBook & Victus laptop repair in Macherla. Out-of-warranty screen, hinge, board & data checks + official HP locator.',
    officialSupportUrl: 'https://support.hp.com/in-en/service-center',
    officialSupportLabel: 'Official HP India Service Centre Locator',
  },
  compaq: {
    title: 'HP Compaq Laptop Service & Upgrades in Macherla',
    description:
      'Independent Compaq Presario laptop SSD upgrades, battery, screen & cooling repair in Macherla, Palnadu, with clear written quotes before work.',
    officialSupportUrl: 'https://support.hp.com/in-en/service-center',
    officialSupportLabel: 'Official HP Support & Service Locator',
  },
  lenovo: {
    title: 'Lenovo Laptop Repair & Independent Service Macherla',
    description:
      'Independent Lenovo ThinkPad, IdeaPad, Yoga & Legion repair in Macherla. Screen, hinge, motherboard repair & data recovery + official Lenovo locator.',
    officialSupportUrl: 'https://pcsupport.lenovo.com/in/en/lenovo-service-provider',
    officialSupportLabel: 'Official Lenovo India Service Provider Locator',
  },
  asus: {
    title: 'ASUS Laptop Repair & Independent Service Macherla',
    description:
      'Independent ASUS VivoBook, ZenBook, ROG & TUF Gaming repair in Macherla. Cooling, screen, hinge, motherboard diagnostics & official ASUS locator links.',
    officialSupportUrl: 'https://www.asus.com/in/support/Service-Center/India/',
    officialSupportLabel: 'Official ASUS India Service Centre Locator',
  },
  acer: {
    title: 'Acer Laptop Repair & Independent Service Macherla',
    description:
      'Independent Acer Aspire, Nitro, Swift & Predator repair in Macherla. Screen, hinge, motherboard & SSD diagnostics + official Acer service locator.',
    officialSupportUrl: 'https://www.acer.com/in-en/support/service-centers',
    officialSupportLabel: 'Official Acer India Service Centre Locator',
  },
  msi: {
    title: 'MSI Laptop Repair & Independent Service Macherla',
    description:
      'Independent MSI Katana, Modern, Prestige & GF gaming laptop repair in Macherla. Cooling, hinge, board diagnostics & official MSI locator links.',
    officialSupportUrl: 'https://in.msi.com/page/service-location-new',
    officialSupportLabel: 'Official MSI India Service Location Finder',
  },
  microsoft: {
    title: 'Microsoft Surface Service & Repair in Macherla',
    description:
      'Independent Microsoft Surface Pro & Surface Laptop battery, charging & data extraction inspection in Macherla, plus official Microsoft warranty links.',
    officialSupportUrl: 'https://support.microsoft.com/en-in/devices',
    officialSupportLabel: 'Official Microsoft Device Repair & Warranty Support',
  },
  samsung: {
    title: 'Samsung Laptop & SSD Data Recovery in Macherla',
    description:
      'Independent Samsung Galaxy Book laptop diagnostics, USB-C charging & Samsung SSD data recovery in Macherla, Palnadu, with official Samsung locator links.',
    officialSupportUrl: 'https://www.samsung.com/in/support/service-center/',
    officialSupportLabel: 'Official Samsung India Service Centre Locator',
  },
  seagate: {
    title: 'Seagate Hard Drive Data Recovery in Macherla',
    description:
      'Looking for a Seagate service centre? Recover important files safely before warranty RMA replacement wipes your drive at ServiceDunia Macherla.',
    officialSupportUrl: 'https://www.seagate.com/in/en/support/warranty-and-replacements/',
    officialSupportLabel: 'Official Seagate Warranty & Replacement Portal',
    isStorageBrand: true,
  },
  'western-digital-wd': {
    title: 'Western Digital (WD) Data Recovery in Macherla',
    description:
      'Searching for a WD service centre? Learn about read-only WD HDD & SSD data recovery in Macherla before submitting drives for manufacturer RMA.',
    officialSupportUrl: 'https://support-en.wd.com/app/warranty_status',
    officialSupportLabel: 'Official Western Digital Warranty & RMA Check',
    isStorageBrand: true,
  },
  sandisk: {
    title: 'SanDisk Pen Drive, SD & SSD Recovery Macherla',
    description:
      'Need SanDisk SD card, pen drive or portable SSD recovery in Macherla? Independent logical recovery checks before official SanDisk warranty swap.',
    officialSupportUrl: 'https://support-en.wd.com/app/warranty_status',
    officialSupportLabel: 'Official SanDisk / WD Warranty Support',
    isStorageBrand: true,
  },
  kingston: {
    title: 'Kingston SSD, RAM & USB Data Recovery Macherla',
    description:
      'Independent Kingston SSD, USB flash drive data recovery & laptop RAM/SSD upgrade compatibility checks in Macherla, Palnadu.',
    officialSupportUrl: 'https://www.kingston.com/en/support',
    officialSupportLabel: 'Official Kingston Technical Support & Warranty',
    isStorageBrand: true,
  },
  crucial: {
    title: 'Crucial SSD & RAM Upgrades & Recovery Macherla',
    description:
      'Independent Crucial NVMe/SATA SSD upgrades, RAM compatibility checks & logical data recovery guidance in Macherla, Palnadu.',
    officialSupportUrl: 'https://www.crucial.com/support',
    officialSupportLabel: 'Official Crucial Support & Warranty Resources',
    isStorageBrand: true,
  },
  canon: {
    title: 'Canon Printer Service Locator & Support Guide',
    description:
      'Searching for a Canon printer service centre near Macherla? Find official Canon service locators and Windows PC printer driver help at ServiceDunia.',
    officialSupportUrl: 'https://in.canon/en/consumer/web/support-service-center',
    officialSupportLabel: 'Official Canon India Service Centre Locator',
    isPrinterBrand: true,
  },
  epson: {
    title: 'Epson Printer Service Locator & Support Guide',
    description:
      'Looking for an Epson printer service centre near Macherla? Access official Epson service links plus desktop/Windows printer setup support.',
    officialSupportUrl: 'https://www.epson.co.in/Support/ServiceCenterLocator',
    officialSupportLabel: 'Official Epson India Service Centre Locator',
    isPrinterBrand: true,
  },
  brother: {
    title: 'Brother Printer Service Locator & Support Guide',
    description:
      'Need a Brother printer service centre near Macherla? Check official Brother service locator links and Windows printer driver support options.',
    officialSupportUrl: 'https://www.brother.in/en/support/service-center',
    officialSupportLabel: 'Official Brother India Service Centre Locator',
    isPrinterBrand: true,
  },
  xerox: {
    title: 'Xerox Printer Support & Official Locator Guide',
    description:
      'Searching for Xerox printer support near Macherla? Find official Xerox service resources and Windows PC connectivity help at ServiceDunia.',
    officialSupportUrl: 'https://www.support.xerox.com/',
    officialSupportLabel: 'Official Xerox Support & Drivers Portal',
    isPrinterBrand: true,
  },
};

const CANONICAL_CCTV_BRAND_BY_SLUG = new Map(QUOTE_CANONICAL_BRANDS.map((b) => [b.slug, b]));

const clamp = (value: string, max: number) =>
  value.length > max ? `${value.slice(0, max - 1).trimEnd()}…` : value;

export function buildBrandSeoMetadata(brand: DeviceBrandDto): { title: string; description: string } {
  const slug = brand.slug.toLowerCase();
  const mapped = BRAND_SEO_MAP[slug];
  if (mapped) {
    return {
      title: clamp(mapped.title, MAX_RAW_BRAND_TITLE),
      description: clamp(mapped.description, SEO_LIMITS.DESCRIPTION_MAX),
    };
  }
  const { city, district } = BUSINESS_SETTINGS.address;
  const isCctvOnly = brand.deviceTypes?.includes('CCTV') && !brand.deviceTypes.some((t) => ['LAPTOP', 'MACBOOK', 'DESKTOP'].includes(t));
  if (isCctvOnly || CANONICAL_CCTV_BRAND_BY_SLUG.has(slug)) {
    return {
      title: clamp(`${brand.name} CCTV Sales, Installation & Repair ${city}`, MAX_RAW_BRAND_TITLE),
      description: clamp(
        `Independent ${brand.name} CCTV camera, DVR/NVR installation, repair, AMC & Smart Quote enquiries in ${city}, ${district}.`,
        SEO_LIMITS.DESCRIPTION_MAX,
      ),
    };
  }
  const series = (brand.modelFamilies || []).slice(0, 3).map((m) => m.name).join(', ');
  return {
    title: clamp(`Looking for ${brand.name} Repair in ${city}?`, MAX_RAW_BRAND_TITLE),
    description: clamp(
      `Independent ${brand.name}${series ? ` (${series})` : ''} out-of-warranty diagnostics, hardware repair & data recovery in ${city}, ${district}.`,
      SEO_LIMITS.DESCRIPTION_MAX,
    ),
  };
}

export function getBrandOfficialSupport(brand: DeviceBrandDto): Pick<BrandSeoProfile, 'officialSupportUrl' | 'officialSupportLabel' | 'isStorageBrand' | 'isPrinterBrand' | 'isCctvBrand'> {
  const slug = brand.slug.toLowerCase();
  const entry = BRAND_SEO_MAP[slug] || (brand.parentBrandSlug ? BRAND_SEO_MAP[brand.parentBrandSlug] : undefined);
  const cctvBrand = CANONICAL_CCTV_BRAND_BY_SLUG.get(slug);
  const isCctvBrand = Boolean(cctvBrand) || Boolean(brand.deviceTypes?.includes('CCTV') && !brand.deviceTypes.some((t) => ['LAPTOP', 'MACBOOK', 'DESKTOP', 'STORAGE'].includes(t)));
  return {
    officialSupportUrl: entry?.officialSupportUrl || cctvBrand?.website,
    officialSupportLabel: entry?.officialSupportLabel || (cctvBrand ? `Official ${brand.name} Product & Support Site` : undefined),
    isStorageBrand: Boolean(entry?.isStorageBrand) || brand.deviceTypes?.every((t) => t === 'STORAGE'),
    isPrinterBrand: Boolean(entry?.isPrinterBrand) || brand.deviceTypes?.every((t) => t === 'PRINTER' || t === 'SCANNER'),
    isCctvBrand,
  };
}
