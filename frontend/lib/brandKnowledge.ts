import { BUSINESS_SETTINGS, type DeviceBrandDto, type FaqItemDto } from '@servicedunia/contracts';

export interface BrandRepairProfile {
  commonIssues: string[];
  modelGuidance: string;
}

const BRAND_PROFILES: Record<string, BrandRepairProfile> = {
  apple: {
    commonIssues: ['USB-C/MagSafe charging rail & CD3215/CD3217 controller faults', 'Swollen batteries pushing Force Touch trackpads', 'Retina flexgate backlight & liquid spill board corrosion'],
    modelGuidance: 'Intel MacBooks (older Air/Pro) allow select modular storage checks, whereas T2 and Apple Silicon (M1–M4) models use soldered RAM and encrypted onboard SSDs.',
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
};

export function getBrandRepairProfile(brand: DeviceBrandDto): BrandRepairProfile {
  const slug = brand.slug.toLowerCase();
  if (BRAND_PROFILES[slug]) return BRAND_PROFILES[slug];
  if (brand.parentBrandSlug && BRAND_PROFILES[brand.parentBrandSlug]) return BRAND_PROFILES[brand.parentBrandSlug];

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
