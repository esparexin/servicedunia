const { CONTENT_STATUS } = require('../../constants');
const { LOCATION } = require('./serviceduniaCategoriesData');

const REPAIR_SERVICES_SEED = [
  {
    title: 'Chip-Level Laptop Motherboard Repair in Macherla',
    slug: 'chip-level-laptop-motherboard-repair-macherla',
    categorySlug: 'laptop-repair',
    shortDescription: 'Component-level fault diagnosis and repair for dead, short-circuit, or no-display laptops.',
    description:
      'When a laptop fails to power on, turns off under load, or shows no display after charger verification, component-level motherboard troubleshooting avoids expensive full board replacement where feasible. ServiceDunia tests power rails, charging ICs, BIOS firmware, and display circuits before issuing an itemized approval estimate.',
    price: 'Free Diagnosis',
    isPopular: true,
    status: CONTENT_STATUS.DRAFT,
    location: LOCATION,
    seo: {
      metaTitle: 'Chip-Level Laptop Motherboard Repair Macherla | ServiceDunia',
      metaDescription: 'Expert dead-laptop, short-circuit, BIOS, and power-rail motherboard diagnostics in Macherla, Palnadu. Free WhatsApp diagnosis.',
      keywords: ['chip level laptop repair macherla', 'dead laptop fix palnadu'],
    },
    faqItems: [
      { question: 'What happens if my motherboard cannot be repaired?', answer: 'We follow a free diagnosis policy — if the board cannot be fixed or you decline the estimate, no repair fee is charged.' },
    ],
  },
  {
    title: 'Laptop Screen & Display Replacement in Macherla',
    slug: 'laptop-screen-display-replacement-macherla',
    categorySlug: 'laptop-repair',
    shortDescription: 'Panel replacement for cracked, flickering, dim, or line-affected FHD and HD laptop screens.',
    description:
      'Cracked LCD panels, vertical lines, backlight bleed, or eDP display cable faults are diagnosed accurately to match size, resolution, pin connector, and refresh rate. Hinges and display bezels are checked during installation to protect the new panel.',
    price: 'Free Diagnosis',
    isPopular: true,
    status: CONTENT_STATUS.DRAFT,
    location: LOCATION,
    seo: {
      metaTitle: 'Laptop Screen Replacement in Macherla | ServiceDunia',
      metaDescription: 'Accurate FHD/HD LED and IPS display replacement for Dell, HP, Lenovo, Asus, and Acer laptops in Macherla.',
      keywords: ['laptop screen replacement macherla', 'broken display repair palnadu'],
    },
  },
  {
    title: 'Laptop Battery, Charger & DC Jack Repair',
    slug: 'laptop-battery-charger-dc-jack-repair',
    categorySlug: 'laptop-repair',
    shortDescription: 'Fix swollen batteries, rapid drain, loose charging ports, and adapter recognition errors.',
    description:
      'We test the charger output, DC jack socket, battery health, and motherboard charging controller before recommending replacement. Genuine-specification batteries and DC jacks prevent sudden shutdowns and board stress.',
    price: 'Free Diagnosis',
    isPopular: false,
    status: CONTENT_STATUS.DRAFT,
    location: LOCATION,
    seo: {
      metaTitle: 'Laptop Battery & Charging Port Repair Macherla | ServiceDunia',
      metaDescription: 'Diagnose and replace swollen batteries, adapters, and loose DC charging ports in Macherla, Palnadu.',
      keywords: ['laptop battery replacement macherla', 'dc jack repair palnadu'],
    },
  },
  {
    title: 'Laptop Keyboard, Trackpad & Hinge Repair',
    slug: 'laptop-keyboard-trackpad-hinge-repair',
    categorySlug: 'laptop-repair',
    shortDescription: 'Repair stuck or dead keys, erratic touchpads, and broken laptop display hinges or body panels.',
    description:
      'Stiff hinges quickly crack base panels and pull screen cables. ServiceDunia reinforces hinge mounts cleanly and installs model-matched backlit or non-backlit keyboards and trackpads tested across every key.',
    price: 'Free Diagnosis',
    isPopular: false,
    status: CONTENT_STATUS.DRAFT,
    location: LOCATION,
    seo: {
      metaTitle: 'Laptop Keyboard & Hinge Repair Macherla | ServiceDunia',
      metaDescription: 'Broken hinge fabrication, palmrest checks, keyboard and trackpad replacements in Macherla, Palnadu.',
      keywords: ['laptop hinge repair macherla', 'keyboard replacement palnadu'],
    },
  },
  {
    title: 'Laptop Overheating, Fan & Liquid Spill Service',
    slug: 'laptop-overheating-fan-liquid-spill-service',
    categorySlug: 'laptop-repair',
    shortDescription: 'Thermal paste renewal, dust cleaning, noisy fan replacement, and emergency liquid spill cleaning.',
    description:
      'Thermal throttling and fan rattle shorten motherboard life. We clean cooling vents, renew thermal compound, replace failing fans, and perform ultrasonic/chemical cleaning on moisture-affected boards.',
    price: 'Free Diagnosis',
    isPopular: false,
    status: CONTENT_STATUS.DRAFT,
    location: LOCATION,
    seo: {
      metaTitle: 'Laptop Cooling & Liquid Spill Repair Macherla | ServiceDunia',
      metaDescription: 'Overheating cleanup, fan replacement, and emergency water/coffee spill service for laptops in Macherla.',
      keywords: ['laptop overheating clean macherla', 'liquid damage laptop repair'],
    },
  },
  {
    title: 'MacBook Air & Pro Logic Board, Display & Battery Service',
    slug: 'macbook-air-pro-repair-macherla',
    categorySlug: 'macbook-repair',
    shortDescription: 'Specialized MacBook diagnostics for USB-C charging, Retina screen, battery, and logic board issues.',
    description:
      'ServiceDunia handles Apple MacBook Air and MacBook Pro inspections in Macherla, covering Type-C power faults, battery swelling, trackpad/keyboard failures, liquid spill remediation, and macOS recovery.',
    price: 'Free Diagnosis',
    isPopular: true,
    status: CONTENT_STATUS.DRAFT,
    location: LOCATION,
    seo: {
      metaTitle: 'MacBook Air & Pro Repair in Macherla | ServiceDunia',
      metaDescription: 'Independent MacBook display, battery, keyboard, Type-C port, and logic board diagnostics in Macherla, Palnadu.',
      keywords: ['macbook repair macherla', 'macbook battery screen palnadu'],
    },
  },
  {
    title: 'Desktop PC Repair, SMPS & SSD/RAM Upgrade',
    slug: 'desktop-pc-repair-smps-upgrade-macherla',
    categorySlug: 'desktop-repair',
    shortDescription: 'Troubleshooting for no-boot PCs, SMPS faults, motherboard issues, and NVMe SSD/RAM speed upgrades.',
    description:
      'Complete bench testing for office, billing, and home desktops in Macherla and surrounding towns. Includes power supply inspection, thermal maintenance, OS installation, and NVMe/SATA SSD upgrades.',
    price: 'Free Diagnosis',
    isPopular: true,
    status: CONTENT_STATUS.DRAFT,
    location: LOCATION,
    seo: {
      metaTitle: 'Desktop Repair & SSD Upgrade Macherla | ServiceDunia',
      metaDescription: 'Fast desktop PC troubleshooting, power supply change, and RAM/SSD speed upgrades in Macherla, Palnadu.',
      keywords: ['desktop repair macherla', 'computer ssd upgrade palnadu'],
    },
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
    shortDescription: 'Confidential file recovery from deleted partitions, corrupted drives, USBs, and unbootable PCs.',
    description:
      'Stop writing new files if a drive stops mounting or asks to format. ServiceDunia clones readable sectors safely and recovers photos, Tally data, documents, and project files with strict privacy.',
    price: 'Free Diagnosis',
    isPopular: true,
    status: CONTENT_STATUS.DRAFT,
    location: LOCATION,
    seo: {
      metaTitle: 'HDD & SSD Data Recovery in Macherla | ServiceDunia',
      metaDescription: 'Safe logical data recovery and backup from laptop HDDs, SSDs, and external drives in Macherla, Palnadu.',
      keywords: ['data recovery macherla', 'hard disk file recovery palnadu'],
    },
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
