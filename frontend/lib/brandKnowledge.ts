import { BUSINESS_SETTINGS, type DeviceBrandDto, type FaqItemDto } from '@servicedunia/contracts';
import { getBrandOfficialSupport } from './brandMetadata';

export interface BrandRepairProfile {
  commonIssues: string[];
  modelGuidance: string;
}

const BRAND_PROFILES: Record<string, BrandRepairProfile> = {
  apple: {
    commonIssues: ['USB-C/MagSafe charging rail & CD3215/CD3217 controller faults', 'Swollen batteries pushing Force Touch trackpads', 'Retina flexgate backlight & liquid spill board corrosion'],
    modelGuidance: 'Older Intel MacBooks, iMac, and Mac mini allow select modular storage checks, whereas T2 and Apple Silicon (M1–M4) models use soldered RAM and encrypted onboard SSDs.',
  },
  dell: {
    commonIssues: ['Inspiron/Vostro display hinge mount cracking & bezel separation', 'DC power jack pin wear & adapter ID recognition errors', 'XPS/Precision USB-C charging & thermal fan throttling'],
    modelGuidance: 'Inspiron, Latitude, Vostro, and Precision support RAM/SSD upgrades on most models, while XPS ultrabooks often use soldered LPDDR memory.',
  },
  alienware: {
    commonIssues: ['High-wattage power rail & GPU thermal throttling under load', 'Dual-fan heatsink dust buildup & VRM thermal pad wear', '144Hz–240Hz display panel & AlienFX keyboard faults'],
    modelGuidance: 'Gaming chassis require high-conductivity thermal servicing and exact wattage adapter checks before board or GPU diagnostics.',
  },
  hp: {
    commonIssues: ['Pavilion/Notebook hinge mount cracking & lid alignment stress', 'Victus/Omen gaming fan noise, overheating & thermal cutoff', 'Charging port looseness & BIOS update black-screen stalls'],
    modelGuidance: 'Pavilion, EliteBook, ProBook, Victus, and Omen offer good RAM/NVMe upgradability; Spectre and slim Envy units require slot checks first.',
  },
  compaq: {
    commonIssues: ['Legacy Presario DC jack wear, aging batteries & slow HDDs', 'Fan dust buildup causing sudden thermal shutdowns', 'Keyboard membrane & display inverter/LED faults'],
    modelGuidance: 'Upgrading aging HDDs to SATA SSDs and cleaning heatsinks restores everyday responsiveness cost-effectively.',
  },
  lenovo: {
    commonIssues: ['IdeaPad hinge bracket failure & plastic casing cracks', 'ThinkPad USB-C Thunderbolt firmware & charging faults', 'Legion/LOQ dual-fan thermal throttling & keyboard swaps'],
    modelGuidance: 'ThinkPad, ThinkBook, Legion, and LOQ support easy storage/RAM upgrades; Yoga and slim IdeaPad models may have one soldered RAM bank.',
  },
  asus: {
    commonIssues: ['ROG/TUF Gaming overheating, GPU throttling & Wi-Fi card drops', 'VivoBook hinge stiffness & eDP display cable wear', 'ZenBook USB-C charging & soldered memory verification'],
    modelGuidance: 'ROG, TUF Gaming, and VivoBook typically support NVMe/RAM expansion; ZenBook ultrabooks often solder RAM.',
  },
  acer: {
    commonIssues: ['Aspire/Extensa hinge mounts & bottom panel cracking', 'Nitro/Predator gaming fan bearing wear & thermal throttling', 'Swift thin-and-light USB-C charging & battery drain'],
    modelGuidance: 'Aspire, Nitro, Predator, and TravelMate allow standard DDR/SSD upgrades; Acer Swift uses soldered LPDDR RAM.',
  },
  msi: {
    commonIssues: ['GF/Cyborg/Katana hinge stress near thin display bezels', 'Gaming CPU/GPU overheating & high-RPM fan wear', 'Modern/Prestige USB-C charging & keyboard backlight faults'],
    modelGuidance: 'Most MSI Katana, GF, and Modern models support NVMe/RAM upgrades verified by exact chassis generation.',
  },
  microsoft: {
    commonIssues: ['Swollen Surface battery lifting bonded display glass', 'Touchscreen ghost touch, cracked digitizer & Surface Connect charging', 'Thermal throttling & SSD/RAM upgrade restrictions'],
    modelGuidance: 'Microsoft Surface screens are optically bonded and RAM is soldered; battery and display service require specialized opening checks.',
  },
  samsung: {
    commonIssues: ['Galaxy Book ultra-thin hinge & AMOLED/LCD display care', 'USB-C PD charging port & swollen battery checks', 'Soldering-based RAM limits vs M.2 NVMe SSD expansion'],
    modelGuidance: 'Samsung Galaxy Book models use slim aluminum chassis with soldered RAM; NVMe storage availability depends on sub-model.',
  },
  lg: {
    commonIssues: ['Ultra-light magnesium casing flex & hinge alignment', 'USB-C Thunderbolt charging & battery cycle wear', 'Display panel & keyboard flex cable sensitivity'],
    modelGuidance: 'LG Gram ultrabooks prioritize weight savings with soldered RAM on most variants and M.2 NVMe storage slots.',
  },
  gigabyte: {
    commonIssues: ['AORUS/G5 gaming overheating & dual-fan bearing noise', 'High-refresh display cable & DC charging jack wear', 'GPU thermal throttling & NVMe/RAM expansion checks'],
    modelGuidance: 'Gigabyte gaming laptops typically include dual M.2 and SODIMM slots; cooling maintenance every 6–12 months prevents throttling.',
  },
  razer: {
    commonIssues: ['CNC aluminum chassis battery swelling pressing trackpads', 'Vapor-chamber dust buildup & high-temp GPU throttling', 'USB-C PD & proprietary charger port diagnostics'],
    modelGuidance: 'Razer Blade models pack high heat in compact shells; prompt battery swelling inspection protects the trackpad and chassis.',
  },
  seagate: {
    commonIssues: ['External USB drive not detected, RAW partition & slow file transfer', 'Clicking/beeping mechanical head faults after desk drops', 'Warranty RMA replacement vs preserving irreplaceable photos/Tally files'],
    modelGuidance: 'Manufacturer warranty swaps replace failed Seagate drives without recovering files; ServiceDunia checks read-only data extraction first.',
  },
  'western-digital-wd': {
    commonIssues: ['WD My Passport / Elements USB bridge or unreadable partition errors', 'WD Green/Blue SATA & NVMe SSD boot failures', 'Protecting files prior to official WD warranty replacement'],
    modelGuidance: 'WD warranty replacements wipe or replace drives; stop writing sectors and inspect readability first if data matters.',
  },
  sandisk: {
    commonIssues: ['Pen drive / SD card showing 0 bytes, RAW format, or write errors', 'Portable Extreme SSD slowdowns or disconnection faults', 'Accidental camera/phone memory card deletion recovery'],
    modelGuidance: 'Flip SD write-protect tabs and stop saving files immediately so read-only recovery has the highest chance before TRIM or overwrite.',
  },
  kingston: {
    commonIssues: ['Kingston A400 / NVMe SSD boot hangs and unreadable OS partitions', 'USB flash drive partition corruption & file extraction', 'Compatible DDR4/DDR5 laptop & desktop RAM upgrade verification'],
    modelGuidance: 'Before claiming warranty replacement on a failing SSD, back up or image critical partitions while sectors remain readable.',
  },
  crucial: {
    commonIssues: ['Crucial BX/MX/P-series SSD firmware or boot volume errors', 'DDR4/DDR5 laptop memory compatibility & POST troubleshooting', 'OS migration and data extraction from slow or failing drives'],
    modelGuidance: 'We verify M.2 NVMe vs SATA slot support and extract readable user files before swapping any failing storage unit.',
  },
  canon: {
    commonIssues: ['Windows PC & laptop Canon printer driver, spooler & Wi-Fi setup errors', 'In-warranty Canon hardware claims handled by official Canon service centres', 'USB/network print queue troubleshooting on billing and office PCs'],
    modelGuidance: 'ServiceDunia is an independent computer repair centre; for Canon printer hardware warranty claims or parts, check the official Canon India service locator.',
  },
  epson: {
    commonIssues: ['Windows EcoTank/inkjet driver, spooler & Wi-Fi printing errors on PCs', 'In-warranty Epson printhead or ink-pad service via official Epson centres', 'Office desktop USB & LAN printer sharing setup'],
    modelGuidance: 'For official Epson printer warranty repairs, use Epson India support; ServiceDunia assists with Windows desktop/laptop printer connectivity in Macherla.',
  },
  brother: {
    commonIssues: ['Windows laser/inkjet Brother printer driver & network scan setup', 'In-warranty Brother hardware faults routed to official Brother centres', 'Desktop spooler & billing software printing checks'],
    modelGuidance: 'Contact official Brother India centres for in-warranty printer hardware repairs; ServiceDunia resolves PC/laptop printer driver issues locally.',
  },
};

export function getBrandRepairProfile(brand: DeviceBrandDto): BrandRepairProfile {
  const slug = brand.slug.toLowerCase();
  if (BRAND_PROFILES[slug]) return BRAND_PROFILES[slug];
  if (brand.parentBrandSlug && BRAND_PROFILES[brand.parentBrandSlug]) return BRAND_PROFILES[brand.parentBrandSlug];
  if (getBrandOfficialSupport(brand).isCctvBrand) {
    return {
      commonIssues: [
        `${brand.name} CCTV camera no-video, IR night-vision blackout & BNC/PoE link drops`,
        `${brand.name} DVR/NVR beeping, surveillance HDD errors & 12V SMPS power faults`,
        `${brand.name} mobile P2P remote viewing offline fixes & multi-camera expansion`,
      ],
      modelGuidance: `${brand.name} camera resolution, DVR/NVR channel capacity, PoE budget, and cabling compatibility are verified prior to installation or repair at our ${BUSINESS_SETTINGS.address.city} centre.`,
    };
  }

  return {
    commonIssues: [
      `${brand.name} dead / no-power, DC or USB-C charging & battery swelling checks`,
      `${brand.name} LCD/LED screen, hinge mount, keyboard & touchpad service`,
      `${brand.name} overheating, cooling fan cleaning, SSD/RAM upgrade & OS recovery`,
    ],
    modelGuidance: `${brand.name} component compatibility, memory slots, and display connector pins are verified by exact model and serial number at our ${BUSINESS_SETTINGS.address.city} bench.`,
  };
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

  return [
    {
      question: `Is ServiceDunia an authorised ${brand.name} service centre in ${city}?`,
      answer:
        `No. ServiceDunia is an independent repair centre in ${city}, ${district}, ${state}—not an authorised ${brand.name} service centre or partner. ` +
        `For active in-warranty claims, use official ${brand.name} support first; for out-of-warranty devices, we offer transparent independent diagnostics and repair.`,
    },
    {
      question: `Which ${brand.name} issues does ServiceDunia inspect in ${city}?`,
      answer: `ServiceDunia services ${brand.name}${series ? ` (${series})` : ''} for ${profile.commonIssues[0].toLowerCase()}, ${profile.commonIssues[1].toLowerCase()}, and data preservation.`,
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
