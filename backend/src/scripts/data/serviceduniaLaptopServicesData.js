const { DEFAULT_SERVICE_TECHNICAL_GUIDES } = require('@servicedunia/contracts');
const { CONTENT_STATUS, DEVICE_TYPES } = require('../../constants');
const { LOCATION } = require('./serviceduniaCategoriesData');
const { LAPTOP_FAQS } = require('./serviceduniaLaptopFaqsData');
const { LAPTOP_EXTRA_FAQS } = require('./serviceduniaLaptopExtraFaqsData');

const ALL_LAPTOP_BRANDS = [
  'dell', 'hp', 'lenovo', 'asus', 'acer', 'msi', 'samsung', 'microsoft', 'lg',
  'toshiba-dynabook', 'dynabook', 'sony-vaio', 'vaio', 'fujitsu',
  'xiaomi-redmi', 'redmi', 'honor', 'realme', 'razer', 'gigabyte',
  'alienware', 'huawei', 'infinix', 'avita', 'compaq',
];

const UPGRADABLE_RAM_SSD_FAMILIES = [
  'Inspiron', 'Latitude', 'Vostro', 'Precision', 'Alienware', 'Alienware M-Series', 'Alienware Area-51m',
  'Pavilion', 'EliteBook', 'ProBook', 'Victus', 'Omen', 'Presario',
  'IdeaPad', 'ThinkPad', 'ThinkBook', 'Legion', 'LOQ',
  'VivoBook', 'ROG', 'TUF Gaming', 'ExpertBook',
  'Aspire', 'Nitro', 'Predator', 'TravelMate', 'Extensa',
  'Modern', 'GF / Cyborg', 'Katana', 'Stealth / Raider',
  'Satellite', 'Tecra', 'Satellite Pro', 'Lifebook', 'AORUS', 'G5 / G6',
];

const GAMING_WORKSTATION_FAMILIES = [
  'Precision', 'Alienware', 'Alienware M-Series', 'Alienware X-Series', 'Alienware Area-51m',
  'Victus', 'Omen', 'Legion', 'LOQ', 'ThinkPad',
  'ROG', 'TUF Gaming', 'Nitro', 'Predator',
  'GF / Cyborg', 'Katana', 'Stealth / Raider', 'Blade', 'AORUS', 'AERO', 'G5 / G6',
];

const GAMING_BRANDS = ['dell', 'alienware', 'hp', 'lenovo', 'asus', 'acer', 'msi', 'razer', 'gigabyte'];

const TOUCHSCREEN_BRANDS = [
  'dell', 'hp', 'lenovo', 'asus', 'acer', 'microsoft', 'samsung', 'lg', 'fujitsu', 'toshiba-dynabook', 'dynabook',
];

const TOUCHSCREEN_FAMILIES = [
  'Inspiron', 'Latitude', 'XPS', 'Pavilion', 'Envy', 'Spectre', 'EliteBook',
  'IdeaPad', 'ThinkPad', 'Yoga', 'VivoBook', 'ZenBook', 'Swift', 'Aspire',
  'Surface Laptop', 'Surface Pro', 'Surface Book', 'Surface Go',
  'Galaxy Book', 'Gram', 'Portégé', 'Tecra', 'Lifebook',
];

const ALL_FAQS = { ...LAPTOP_FAQS, ...LAPTOP_EXTRA_FAQS };

const svc = ({ metaTitle, metaDescription, keywords, ...cfg }) => ({
  categorySlug: 'laptop-repair',
  deviceTypes: [DEVICE_TYPES.LAPTOP],
  brandSlugs: ALL_LAPTOP_BRANDS,
  price: 'Free Diagnosis',
  isPopular: false,
  status: CONTENT_STATUS.DRAFT,
  location: LOCATION,
  seo: { metaTitle, metaDescription, keywords },
  ...cfg,
  technicalGuide: cfg.technicalGuide || DEFAULT_SERVICE_TECHNICAL_GUIDES[cfg.slug],
  faqItems: ALL_FAQS[cfg.slug] || cfg.faqItems || [],
});

const CORE_LAPTOP_SERVICES = [
  svc({
    title: 'Dead Laptop, No-Power & Health Diagnosis in Macherla',
    slug: 'laptop-diagnosis-health-check-macherla',
    supportedModelFamilies: [...GAMING_WORKSTATION_FAMILIES, 'Inspiron', 'Latitude', 'Pavilion', 'VivoBook', 'Aspire', 'Surface Laptop', 'MateBook', 'INBook', 'Liber'],
    symptomKeys: ['no_power', 'no_display', 'slow_performance', 'frequent_restart', 'power_button_fault'],
    isPopular: true,
    shortDescription: 'Free full diagnosis for dead laptops, no-power, automatic shutdown, power button, and boot failures.',
    description:
      'Complete bench diagnosis in Macherla before repair: dead laptop and no-power checks, intermittent power and automatic shutdown isolation, ' +
      'power button testing, black-screen verification, and stability checks under load with clear written approval quotes.',
    metaTitle: 'Computer & Dead Laptop Repair Diagnosis Macherla',
    metaDescription: 'Free initial diagnosis for dead laptops, no-power PCs, random shutdowns, and computer repair across all brands in Macherla, Palnadu.',
    keywords: ['dead laptop repair macherla', 'no power laptop diagnosis palnadu'],
  }),
  svc({
    title: 'Laptop Battery, Charger, DC Jack & USB-C Charging Repair',
    slug: 'laptop-battery-charger-dc-jack-repair',
    supportedModelFamilies: ['Inspiron', 'Latitude', 'Vostro', 'Pavilion', 'EliteBook', 'ProBook', 'IdeaPad', 'ThinkPad', 'VivoBook', 'Aspire', 'Modern', 'Surface Laptop', 'MateBook', 'INBook', 'Liber', 'MagicBook'],
    symptomKeys: ['not_charging', 'battery_drain', 'no_power', 'charging_ic_port'],
    isPopular: true,
    shortDescription: 'Battery diagnosis, safe swollen battery replacement, charger checks, DC jack, USB-C PD, and charging IC repair.',
    description:
      'Power and charging service covering battery health testing, safe swollen battery replacement, adapter verification, DC jack replacement, ' +
      'USB-C Power Delivery port repair, charging IC diagnostics, and power delivery rail checks matched to exact model specs.',
    metaTitle: 'Laptop Battery & Charging Repair in Macherla',
    metaDescription: 'Safe swollen laptop battery replacement, DC jack, USB-C PD, and charging IC repair in Macherla, Palnadu.',
    keywords: ['laptop battery replacement macherla', 'laptop charging ic usb c repair palnadu'],
  }),
  svc({
    title: 'Laptop Screen, Backlight & Display Replacement in Macherla',
    slug: 'laptop-screen-display-replacement-macherla',
    supportedModelFamilies: [
      ...GAMING_WORKSTATION_FAMILIES,
      'Inspiron', 'Latitude', 'Vostro', 'XPS', 'Pavilion', 'Envy', 'Spectre', 'EliteBook', 'ProBook', 'Presario',
      'IdeaPad', 'ThinkBook', 'Yoga', 'VivoBook', 'ZenBook', 'ExpertBook', 'Aspire', 'Swift', 'Extensa', 'TravelMate',
      'Modern', 'Prestige', 'Galaxy Book', 'Gram', 'Satellite', 'Tecra', 'Portégé', 'VAIO', 'MagicBook', 'Lifebook',
      'MateBook', 'INBook', 'Zero Book', 'Liber', 'Pura', 'Cosmos', 'Mi Notebook', 'RedmiBook', 'realme Book',
    ],
    symptomKeys: ['display_damage', 'no_display'],
    isPopular: true,
    shortDescription: 'Broken LCD, LED and OLED panel replacement, black/white screen, lines, flicker, and backlight repair.',
    description:
      'Matched LCD, LED-backlit and OLED panel replacement for cracked displays, vertical lines, flickering, dim backlight, and black or white screens. ' +
      'Includes eDP display cable checks, external monitor isolation, and 120Hz–240Hz high-refresh gaming panels verified by serial number.',
    metaTitle: 'Laptop Screen & Display Replacement in Macherla',
    metaDescription: 'Cracked laptop LCD, LED, OLED & 144Hz screen replacement in Macherla with eDP pin matching and hinge checks across Dell, HP, Lenovo, Asus & Acer.',
    keywords: ['laptop screen replacement macherla', 'laptop display backlight repair palnadu'],
  }),
  svc({
    title: 'Laptop Motherboard, Short Circuit & Power IC Repair',
    slug: 'chip-level-laptop-motherboard-repair-macherla',
    symptomKeys: ['no_power', 'frequent_restart', 'no_display', 'charging_ic_port', 'bios_firmware_error'],
    isSpecialist: true,
    isPopular: true,
    shortDescription: 'Motherboard and logic board repair, short circuit diagnosis, power IC, EC/KBC, and board replacement.',
    description:
      'Structured motherboard troubleshooting in Macherla: power-rail and short-circuit isolation, power IC and EC/KBC controller checks, ' +
      'component-level board remediation or full board replacement quotes, and dedicated graphics rail diagnostics where schematics permit.',
    metaTitle: 'Laptop & Computer Motherboard Repair in Macherla',
    metaDescription: 'Independent laptop and computer motherboard repair in Macherla: short-circuit, power IC, EC/KBC & charging rail diagnostics with written quotes.',
    keywords: ['laptop motherboard repair macherla', 'laptop short circuit power ic palnadu'],
  }),
  svc({
    title: 'Laptop Keyboard, Touchpad & Power Button Repair',
    slug: 'laptop-keyboard-trackpad-repair-macherla',
    legacySlug: 'laptop-keyboard-trackpad-hinge-repair',
    symptomKeys: ['keyboard_fault', 'power_button_fault', 'liquid_damage'],
    isPopular: true,
    shortDescription: 'Keyboard replacement, damaged keys, backlight, liquid-damaged keyboards, trackpad, and power button repair.',
    description:
      'Input and power-switch service covering full keyboard replacement, single damaged keys where practical, backlit keyboards, liquid-damaged key membranes, ' +
      'trackpad/touchpad click buttons, ribbon cables, and power button switches after checking riveted palm-rest compatibility.',
    metaTitle: 'Laptop Keyboard & Trackpad Repair in Macherla',
    metaDescription: 'Laptop keyboard, backlit key, liquid-damaged keyboard, trackpad, and power button repair in Macherla.',
    keywords: ['laptop keyboard replacement macherla', 'laptop trackpad power button repair palnadu'],
  }),
  svc({
    title: 'Laptop Hinge, Mounts & Body Panel Casing Repair',
    slug: 'laptop-hinge-body-casing-repair-macherla',
    symptomKeys: ['hinge_body_port'],
    shortDescription: 'Loose or broken hinges, damaged hinge mounts, top panel, back cover, bezel, palm rest, and bottom panel.',
    description:
      'Structural casing restoration for cracked, loose, or stiff laptops: hinge repair and replacement, broken brass mount reinforcement, ' +
      'and model-matched display back cover, LCD bezel, top panel, palm rest, and bottom panel replacement.',
    metaTitle: 'Laptop Hinge & Body Casing Repair in Macherla',
    metaDescription: 'Broken laptop hinge repair, brass mount reinforcement, bezel, lid & palm rest replacement for Dell, HP, Lenovo, Asus & Acer in Macherla.',
    keywords: ['laptop hinge repair macherla', 'laptop body panel palmrest repair palnadu'],
  }),
  svc({
    title: 'Laptop Overheating, Cooling Fan & Thermal Care',
    slug: 'laptop-overheating-fan-cooling-service-macherla',
    legacySlug: 'laptop-overheating-fan-liquid-spill-service',
    supportedModelFamilies: [...GAMING_WORKSTATION_FAMILIES, 'Inspiron', 'Pavilion', 'VivoBook', 'Aspire', 'IdeaPad', 'Modern'],
    symptomKeys: ['overheating', 'slow_performance', 'frequent_restart'],
    isPopular: true,
    shortDescription: 'Overheating diagnosis, heatsink and dust cleaning, cooling fan replacement, thermal throttling & paste service.',
    description:
      'Prevent thermal throttling and sudden heat shutdowns: overheating check under load, internal vent and heatsink dust cleaning, ' +
      'cooling fan replacement, and thermal paste and pad renewal verified with temperature monitoring.',
    metaTitle: 'Laptop Cooling, Fan & Overheating Repair Macherla',
    metaDescription: 'Laptop cooling fan replacement, heatsink dust cleaning, thermal paste, and overheating repair in Macherla.',
    keywords: ['laptop overheating clean macherla', 'laptop cooling fan heatsink palnadu'],
  }),
  svc({
    title: 'Laptop RAM, HDD & NVMe SSD Upgrade in Macherla',
    slug: 'laptop-ram-ssd-storage-upgrade-macherla',
    supportedModelFamilies: UPGRADABLE_RAM_SSD_FAMILIES,
    symptomKeys: ['slow_performance', 'storage_not_detected', 'no_display', 'boot_failure'],
    isPopular: true,
    shortDescription: 'RAM upgrade and slot repair, HDD, SATA/NVMe SSD replacement, storage detection checks, and OS cloning.',
    description:
      'Speed and capacity upgrades: DDR4/DDR5 RAM upgrade and slot testing, HDD/SSD/NVMe replacement, storage detection checks, ' +
      'and safe disk cloning. Soldered-LPDDR models (XPS, Yoga, Swift, Surface, Gram, Galaxy Book, MateBook, ZenBook) are verified first.',
    metaTitle: 'Laptop RAM, HDD & NVMe SSD Upgrade Macherla',
    metaDescription: 'Compatible laptop RAM, NVMe/SATA SSD upgrades, slot checks, and OS cloning in Macherla, Palnadu.',
    keywords: ['laptop ssd upgrade macherla', 'laptop ram nvme replacement palnadu'],
  }),
];

module.exports = {
  ALL_LAPTOP_BRANDS,
  GAMING_BRANDS,
  GAMING_WORKSTATION_FAMILIES,
  TOUCHSCREEN_BRANDS,
  TOUCHSCREEN_FAMILIES,
  CORE_LAPTOP_SERVICES,
  svc,
};
