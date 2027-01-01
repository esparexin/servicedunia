import { BUSINESS_SETTINGS, SEO_LIMITS, type DeviceBrandDto } from '@servicedunia/contracts';

export interface BrandSeoProfile {
  title: string;
  description: string;
  officialSupportUrl?: string;
  officialSupportLabel?: string;
  isStorageBrand?: boolean;
  isPrinterBrand?: boolean;
}

const TEMPLATE_SUFFIX_LEN = ` | ${BUSINESS_SETTINGS.brandName}`.length;
const MAX_RAW_BRAND_TITLE = SEO_LIMITS.TITLE_MAX - TEMPLATE_SUFFIX_LEN;

const BRAND_SEO_MAP: Record<string, BrandSeoProfile> = {
  apple: {
    title: 'Looking for an Apple Service Centre in Macherla?',
    description:
      "Looking for MacBook repair in Macherla? Explore ServiceDunia's independent repair services for hardware, software, logic board & data recovery problems.",
    officialSupportUrl: 'https://support.apple.com/en-in/repair',
    officialSupportLabel: 'Official Apple Support & Authorised Repair Locator',
  },
  dell: {
    title: 'Looking for a Dell Service Centre in Macherla?',
    description:
      'Need Dell laptop or desktop repair in Macherla? Explore independent Inspiron, Latitude, Vostro & XPS diagnostics, motherboard repair & data recovery.',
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
    title: 'Looking for an HP Service Centre in Macherla?',
    description:
      'Searching for an HP service centre in Macherla? Get independent HP Pavilion, EliteBook, Victus & desktop diagnostics, out-of-warranty repair & official links.',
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
    title: 'Looking for a Lenovo Service Centre in Macherla?',
    description:
      'Need Lenovo laptop repair in Macherla? Explore independent ThinkPad, IdeaPad, Yoga & Legion diagnostics, hinge/board repair & data recovery options.',
    officialSupportUrl: 'https://pcsupport.lenovo.com/in/en/lenovo-service-provider',
    officialSupportLabel: 'Official Lenovo India Service Provider Locator',
  },
  asus: {
    title: 'Looking for an ASUS Service Centre in Macherla?',
    description:
      'Searching for ASUS laptop repair in Macherla? Independent VivoBook, ZenBook, ROG & TUF Gaming cooling, display, motherboard & data recovery support.',
    officialSupportUrl: 'https://www.asus.com/in/support/Service-Center/India/',
    officialSupportLabel: 'Official ASUS India Service Centre Locator',
  },
  acer: {
    title: 'Looking for an Acer Service Centre in Macherla?',
    description:
      'Looking for an Acer service centre in Macherla? Independent Aspire, Nitro, Swift & Predator diagnostics, screen, hinge, board & SSD repair services.',
    officialSupportUrl: 'https://www.acer.com/in-en/support/service-centers',
    officialSupportLabel: 'Official Acer India Service Centre Locator',
  },
  msi: {
    title: 'Looking for an MSI Service Centre in Macherla?',
    description:
      'Need MSI laptop repair in Macherla? Independent Katana, Modern, Prestige & GF gaming thermal service, hinge repair & out-of-warranty diagnostics.',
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
    title: 'Samsung Galaxy Book & SSD Support in Macherla',
    description:
      'Independent Samsung Galaxy Book diagnostics, USB-C charging & Samsung SSD data recovery in Macherla, Palnadu, with official Samsung locator links.',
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
  const series = (brand.modelFamilies || []).slice(0, 3).map((m) => m.name).join(', ');
  return {
    title: clamp(`Looking for ${brand.name} Repair in ${city}?`, MAX_RAW_BRAND_TITLE),
    description: clamp(
      `Independent ${brand.name}${series ? ` (${series})` : ''} out-of-warranty diagnostics, hardware repair & data recovery in ${city}, ${district}.`,
      SEO_LIMITS.DESCRIPTION_MAX,
    ),
  };
}

export function getBrandOfficialSupport(brand: DeviceBrandDto): Pick<BrandSeoProfile, 'officialSupportUrl' | 'officialSupportLabel' | 'isStorageBrand' | 'isPrinterBrand'> {
  const slug = brand.slug.toLowerCase();
  const entry = BRAND_SEO_MAP[slug] || (brand.parentBrandSlug ? BRAND_SEO_MAP[brand.parentBrandSlug] : undefined);
  return {
    officialSupportUrl: entry?.officialSupportUrl,
    officialSupportLabel: entry?.officialSupportLabel,
    isStorageBrand: Boolean(entry?.isStorageBrand) || brand.deviceTypes?.every((t) => t === 'STORAGE'),
    isPrinterBrand: Boolean(entry?.isPrinterBrand) || brand.deviceTypes?.every((t) => t === 'PRINTER' || t === 'SCANNER'),
  };
}
