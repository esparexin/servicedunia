const { CONTENT_STATUS, DEVICE_TYPES } = require('../../constants');
const { LOCATION } = require('./serviceduniaCategoriesData');
const { CATEGORY_FAQS } = require('./serviceduniaCategoryFaqsData');
const { DEVICE_STORAGE_BRANDS } = require('./serviceduniaDesktopDataRecoveryData');

const REPAIR_SERVICES_SEED = [
  {
    title: 'MacBook Logic Board & No-Power Diagnostics',
    slug: 'macbook-air-pro-repair-macherla',
    categorySlug: 'macbook-repair',
    deviceTypes: [DEVICE_TYPES.MACBOOK],
    brandSlugs: ['apple'],
    supportedModelFamilies: ['MacBook Air', 'MacBook Pro'],
    symptomKeys: ['no_power', 'not_charging', 'no_display', 'frequent_restart'],
    isSpecialist: true,
    shortDescription: 'Dead MacBook power-rail diagnostics, T2/M-series startup faults, and logic board evaluation.',
    description:
      'ServiceDunia inspects non-booting Intel and Apple Silicon MacBook Air and MacBook Pro units in Macherla for no-power faults, ' +
      'shorted USB-C power rails, sleep-wake failures, and logic board remediation quotes before any paid repair.',
    price: 'Free Diagnosis',
    isPopular: true,
    status: CONTENT_STATUS.DRAFT,
    location: LOCATION,
    seo: {
      metaTitle: 'MacBook Air & Pro Repair in Macherla | ServiceDunia',
      metaDescription: 'Independent MacBook no-power, USB-C rail, and logic board diagnostics in Macherla, Palnadu.',
      keywords: ['macbook repair macherla', 'macbook logic board palnadu', 'macbook air pro service', 'apple laptop repair'],
    },
    faqItems: [
      {
        question: 'Can both Intel and M-series MacBooks be diagnosed locally?',
        answer: 'Yes. We inspect both Intel and Apple Silicon MacBook Air and MacBook Pro units in Macherla and provide an itemized estimate before paid work.',
      },
    ],
  },
  {
    title: 'Desktop PC No-Power, SMPS & Diagnosis',
    slug: 'desktop-pc-repair-smps-upgrade-macherla',
    categorySlug: 'desktop-repair',
    deviceTypes: [DEVICE_TYPES.DESKTOP],
    brandSlugs: ['dell', 'alienware', 'hp', 'compaq', 'lenovo', 'asus', 'acer', 'msi', 'gigabyte', 'asrock', 'intel', 'amd', 'apple'],
    supportedModelFamilies: ['OptiPlex', 'Inspiron Desktop', 'Alienware Aurora', 'ProDesk', 'All-in-One', 'ThinkCentre', 'iMac', 'Mac mini'],
    symptomKeys: ['no_power', 'no_display', 'frequent_restart', 'boot_failure', 'power_button_fault'],
    shortDescription: 'Bench diagnosis for no-power desktops, SMPS PSU testing, and unexpected shutdown troubleshooting.',
    description:
      'Complete bench testing for office, billing, and home desktops in Macherla and surrounding towns: ' +
      'ATX SMPS power-supply load verification, front-panel switch and POST checks, and clear component replacement quotes.',
    price: 'Free Diagnosis',
    isPopular: true,
    status: CONTENT_STATUS.DRAFT,
    location: LOCATION,
    seo: {
      metaTitle: 'Desktop Repair & SMPS Diagnosis Macherla | ServiceDunia',
      metaDescription: 'Fast desktop PC no-power troubleshooting, SMPS power supply testing, and fault diagnosis in Macherla, Palnadu.',
      keywords: ['desktop repair macherla', 'pc smps power supply palnadu', 'desktop computer repair macherla'],
    },
    faqItems: [
      {
        question: 'Can you test both branded office desktops and custom-assembled PCs?',
        answer: 'Yes. We diagnose Dell, HP, Lenovo, Asus, Acer, iMac/Mac mini, and assembled Intel or AMD desktop towers in Macherla.',
      },
    ],
  },
  {
    title: 'Printer & Document Scanner Servicing in Macherla',
    slug: 'printer-document-scanner-repair-macherla',
    categorySlug: 'printer-scanner-repair',
    shortDescription: 'Inkjet, ink-tank, laser printer, and ADF/flatbed scanner repair, roller cleaning, and setup.',
    description:
      'Resolve recurring paper jams, blurred printouts, ink-head clogging, fuser film errors, and shared USB/Wi-Fi printer setup for clinics, shops, and offices across Macherla and Palnadu.',
    price: 'Free Diagnosis',
    isPopular: false,
    status: CONTENT_STATUS.DRAFT,
    location: LOCATION,
    seo: {
      metaTitle: 'Printer & Scanner Repair Service Macherla | ServiceDunia',
      metaDescription: 'Laser, inkjet, ink-tank printer and scanner troubleshooting for home and office in Macherla, Palnadu.',
      keywords: ['printer repair macherla', 'scanner service macherla'],
    },
  },
  {
    title: 'Internal HDD & SATA/NVMe SSD Data Recovery',
    slug: 'hard-drive-ssd-data-recovery-macherla',
    categorySlug: 'data-recovery',
    deviceTypes: [DEVICE_TYPES.STORAGE, DEVICE_TYPES.LAPTOP, DEVICE_TYPES.DESKTOP, DEVICE_TYPES.MACBOOK],
    brandSlugs: DEVICE_STORAGE_BRANDS,
    symptomKeys: ['data_loss', 'storage_not_detected'],
    isSpecialist: true,
    shortDescription: 'Confidential logical file recovery assessment from internal 2.5/3.5-inch HDDs and M.2 NVMe or SATA SSDs.',
    description:
      'Stop writing new files if an internal drive stops mounting or asks to format. ' +
      'ServiceDunia clones readable sectors safely from desktop and laptop HDDs or NVMe/SATA SSDs and recovers photos, Tally data, documents, and project files with strict privacy.',
    price: 'Free Diagnosis',
    isPopular: true,
    status: CONTENT_STATUS.DRAFT,
    location: LOCATION,
    seo: {
      metaTitle: 'HDD & SSD Data Recovery in Macherla | ServiceDunia',
      metaDescription: 'Safe logical data recovery and backup from laptop HDDs, SSDs, and external drives in Macherla, Palnadu.',
      keywords: ['data recovery macherla', 'hard disk file recovery palnadu', 'ssd data recovery', 'deleted partition recovery'],
    },
    faqItems: [
      {
        question: 'Is recovery guaranteed if an SSD or clicking hard drive fails?',
        answer: 'No recovery can be guaranteed before inspection. SSD TRIM and mechanical drive wear limit recovery, so we evaluate drive health first and handle customer folders privately.',
      },
    ],
  },
  {
    title: 'Mobile Phone Screen, Battery & Charging Repair',
    slug: 'mobile-phone-repair-macherla',
    categorySlug: 'mobile-phone-repair',
    shortDescription: 'Inspection and parts service for smartphone screens, batteries, Type-C/Lightning ports, and audio.',
    description:
      'Practical smartphone repair in Macherla for broken touch glass, weak batteries, charging IC/port wear, speaker issues, and safe data transfer to a replacement handset.',
    price: 'Free Diagnosis',
    isPopular: false,
    status: CONTENT_STATUS.DRAFT,
    location: LOCATION,
    seo: {
      metaTitle: 'Mobile Phone Screen & Battery Repair Macherla | ServiceDunia',
      metaDescription: 'Dependable mobile phone display, battery, and charging connector diagnostics in Macherla, Palnadu.',
      keywords: ['mobile phone repair macherla', 'smartphone battery screen palnadu'],
    },
  },
];

module.exports = {
  REPAIR_SERVICES_SEED: REPAIR_SERVICES_SEED.map((item) => ({
    ...item,
    faqItems: CATEGORY_FAQS[item.slug] || item.faqItems || [],
  })),
};
