const { CONTENT_STATUS, DEVICE_TYPES } = require('../../constants');
const { LOCATION } = require('./serviceduniaCategoriesData');

const REPAIR_SERVICES_SEED = [
  {
    title: 'MacBook Air & Pro Logic Board, Display & Battery Service',
    slug: 'macbook-air-pro-repair-macherla',
    categorySlug: 'macbook-repair',
    deviceTypes: [DEVICE_TYPES.MACBOOK],
    brandSlugs: ['apple'],
    supportedModelFamilies: ['MacBook Air', 'MacBook Pro'],
    symptomKeys: ['no_power', 'not_charging', 'display_damage', 'keyboard_fault', 'battery_drain', 'liquid_damage'],
    shortDescription: 'MacBook diagnostics for USB-C charging, Retina screen, battery, and logic board issues.',
    description:
      'ServiceDunia handles Apple MacBook Air and MacBook Pro inspections in Macherla, covering Type-C power faults, battery swelling, trackpad and keyboard failures, liquid spill remediation, and macOS recovery for Intel and Apple Silicon units.',
    price: 'Free Diagnosis',
    isPopular: true,
    status: CONTENT_STATUS.DRAFT,
    location: LOCATION,
    seo: {
      metaTitle: 'MacBook Air & Pro Repair in Macherla | ServiceDunia',
      metaDescription: 'Independent MacBook display, battery, keyboard, Type-C port, and logic board diagnostics in Macherla, Palnadu.',
      keywords: ['macbook repair macherla', 'macbook battery screen palnadu', 'macbook air pro service', 'apple laptop repair'],
    },
    faqItems: [
      {
        question: 'Can both Intel and M-series MacBooks be diagnosed locally?',
        answer: 'Yes. We inspect both Intel and Apple Silicon MacBook Air and MacBook Pro units in Macherla and provide an itemized estimate before paid work.',
      },
    ],
  },
  {
    title: 'Desktop PC Repair, SMPS & SSD/RAM Upgrade',
    slug: 'desktop-pc-repair-smps-upgrade-macherla',
    categorySlug: 'desktop-repair',
    deviceTypes: [DEVICE_TYPES.DESKTOP],
    brandSlugs: ['dell', 'hp', 'lenovo', 'asus', 'acer'],
    supportedModelFamilies: ['OptiPlex', 'Inspiron Desktop', 'ProDesk', 'All-in-One', 'ThinkCentre'],
    symptomKeys: ['no_power', 'no_display', 'slow_performance', 'boot_failure', 'frequent_restart'],
    shortDescription: 'Troubleshooting for no-boot PCs, SMPS faults, motherboard issues, and NVMe SSD/RAM speed upgrades.',
    description:
      'Complete bench testing for office, billing, and home desktops in Macherla and surrounding towns. Includes power supply inspection, thermal maintenance, OS installation, and NVMe or SATA SSD and RAM upgrades.',
    price: 'Free Diagnosis',
    isPopular: true,
    status: CONTENT_STATUS.DRAFT,
    location: LOCATION,
    seo: {
      metaTitle: 'Desktop Repair & SSD Upgrade Macherla | ServiceDunia',
      metaDescription: 'Fast desktop PC troubleshooting, power supply change, and RAM/SSD speed upgrades in Macherla, Palnadu.',
      keywords: ['desktop repair macherla', 'computer ssd upgrade palnadu', 'pc repair macherla', 'smps motherboard repair'],
    },
    faqItems: [
      {
        question: 'Can you speed up slow billing or office desktop computers?',
        answer: 'Yes. We test drive health and motherboard slots to recommend compatible SATA or NVMe SSD and RAM upgrades without losing authorized files.',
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
    title: 'Hard Drive, SSD & Partition Data Recovery',
    slug: 'hard-drive-ssd-data-recovery-macherla',
    categorySlug: 'data-recovery',
    deviceTypes: [DEVICE_TYPES.STORAGE, DEVICE_TYPES.LAPTOP, DEVICE_TYPES.DESKTOP, DEVICE_TYPES.MACBOOK],
    brandSlugs: ['western-digital-wd', 'seagate', 'sandisk', 'kingston', 'crucial', 'samsung'],
    symptomKeys: ['data_loss', 'storage_not_detected'],
    isSpecialist: true,
    shortDescription: 'Confidential logical file recovery assessment from deleted partitions, drives, and unbootable PCs.',
    description:
      'Stop writing new files if a drive stops mounting or asks to format. ServiceDunia clones readable sectors safely and recovers photos, Tally data, documents, and project files with strict privacy.',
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

module.exports = { REPAIR_SERVICES_SEED };
