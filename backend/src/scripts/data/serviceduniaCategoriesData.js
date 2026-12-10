const { CONTENT_STATUS, DEVICE_TYPES } = require('../../constants');

const LOCATION = {
  city: 'Macherla',
  state: 'Andhra Pradesh',
  pincode: '522426',
};

const SERVICEDUNIA_CATEGORIES = [
  {
    division: 'Laptop repair',
    name: 'Laptop Repair',
    slug: 'laptop-repair',
    description: 'Motherboard diagnostics, display, battery, hinge, keyboard, and overheating repair in Macherla, Palnadu.',
    icon: '',
    deviceTypes: [DEVICE_TYPES.LAPTOP],
    status: CONTENT_STATUS.DRAFT,
    seo: {
      metaTitle: 'Laptop Repair in Macherla, Palnadu | ServiceDunia',
      metaDescription: 'Free WhatsApp diagnosis for HP, Dell, Lenovo, Asus, and Acer laptop screen, battery, hinge, and motherboard repair in Macherla.',
      keywords: ['laptop repair macherla', 'laptop service palnadu', 'motherboard repair macherla'],
      canonicalUrl: '/services/laptop-repair',
    },
    faqItems: [
      {
        question: 'Which laptop brands do you repair in Macherla?',
        answer: 'We inspect and service HP, Dell, Lenovo, Asus, Acer, MSI, and Apple MacBook laptops with clear upfront diagnosis.',
      },
      {
        question: 'Is device inspection free before approving repairs?',
        answer: 'Yes. Basic problem diagnosis and transparent repair estimates are shared before you authorize paid repair work.',
      },
    ],
  },
  {
    division: 'MacBook repair',
    name: 'MacBook Repair',
    slug: 'macbook-repair',
    description: 'MacBook Air and Pro logic board diagnostics, Retina display, battery, keyboard, and macOS service in Palnadu.',
    icon: '',
    deviceTypes: [DEVICE_TYPES.MACBOOK],
    status: CONTENT_STATUS.DRAFT,
    seo: {
      metaTitle: 'MacBook Repair in Macherla & Palnadu | ServiceDunia',
      metaDescription: 'Independent MacBook Air and Pro battery, screen, Type-C charging, keyboard, and logic board diagnostics in Macherla.',
      keywords: ['macbook repair macherla', 'apple laptop service palnadu'],
      canonicalUrl: '/services/macbook-repair',
    },
    faqItems: [
      {
        question: 'Can Intel and Apple Silicon MacBooks be inspected locally?',
        answer: 'Yes, both Intel and M-series MacBook Air and MacBook Pro units are accepted for free diagnosis in Macherla.',
      },
    ],
  },
  {
    division: 'Desktop repair',
    name: 'Desktop Repair',
    slug: 'desktop-repair',
    description: 'Desktop PC troubleshooting, SMPS replacement, motherboard diagnostics, and SSD/RAM upgrades in Macherla.',
    icon: '',
    deviceTypes: [DEVICE_TYPES.DESKTOP],
    status: CONTENT_STATUS.DRAFT,
    seo: {
      metaTitle: 'Desktop PC Repair & Upgrades in Macherla | ServiceDunia',
      metaDescription: 'Custom PC servicing, no-display troubleshooting, SMPS power fixes, and SSD/RAM performance upgrades in Macherla, Palnadu.',
      keywords: ['desktop repair macherla', 'pc upgrade palnadu', 'computer service macherla'],
      canonicalUrl: '/services/desktop-repair',
    },
    faqItems: [
      {
        question: 'Can you upgrade old office desktops with SSDs?',
        answer: 'Yes. We evaluate your motherboard SATA or NVMe support and recommend suitable SSD and RAM upgrades.',
      },
    ],
  },
  {
    division: 'Printer and scanner repair',
    name: 'Printer & Scanner Repair',
    slug: 'printer-scanner-repair',
    description: 'Inkjet, laser printer, and document scanner paper-feed, fuser, cartridge, and driver servicing in Palnadu.',
    icon: '',
    status: CONTENT_STATUS.DRAFT,
    seo: {
      metaTitle: 'Printer & Scanner Repair in Macherla | ServiceDunia',
      metaDescription: 'Laser, inkjet, tank printer and scanner repair for homes, shops, and offices across Macherla and Palnadu.',
      keywords: ['printer repair macherla', 'scanner service palnadu'],
      canonicalUrl: '/services/printer-scanner-repair',
    },
    faqItems: [
      {
        question: 'Do you service ink-tank and laser office printers?',
        answer: 'Yes, we diagnose paper jams, ink flow, roller wear, fuser faults, and USB or Wi-Fi connectivity issues.',
      },
    ],
  },
  {
    division: 'Data recovery support',
    name: 'Data Recovery',
    slug: 'data-recovery',
    description: 'Logical recovery and backup support for formatted drives, corrupted partitions, SSDs, and external HDDs.',
    icon: '',
    deviceTypes: [DEVICE_TYPES.STORAGE, DEVICE_TYPES.LAPTOP, DEVICE_TYPES.DESKTOP, DEVICE_TYPES.MACBOOK],
    status: CONTENT_STATUS.DRAFT,
    seo: {
      metaTitle: 'Data Recovery Service in Macherla | ServiceDunia',
      metaDescription: 'Confidential file recovery and drive health inspection for laptops, desktops, HDDs, SSDs, and memory cards in Macherla.',
      keywords: ['data recovery macherla', 'hard disk recovery palnadu'],
      canonicalUrl: '/services/data-recovery',
    },
    faqItems: [
      {
        question: 'How is data privacy handled during recovery?',
        answer: 'Customer storage is checked only to recover requested folders and is never copied or shared outside authorized backup steps.',
      },
    ],
  },
  {
    division: 'Networking and IT support',
    name: 'Networking & IT Support',
    slug: 'networking-it-support',
    description: 'Wi-Fi router setup, structured office LAN cabling, OS troubleshooting, and software support in Palnadu.',
    icon: '',
    status: CONTENT_STATUS.DRAFT,
    seo: {
      metaTitle: 'Networking & IT Support in Macherla | ServiceDunia',
      metaDescription: 'Home and office Wi-Fi setup, LAN cabling, shared printer networking, and Windows/software support in Macherla.',
      keywords: ['it support macherla', 'wifi networking palnadu'],
      canonicalUrl: '/services/networking-it-support',
    },
  },
  {
    division: 'Doorstep repair',
    name: 'Doorstep Repair',
    slug: 'doorstep-repair',
    description: 'On-site technician visits across Macherla for desktops, Wi-Fi, printers, CCTV checks, and minor laptop faults.',
    icon: '',
    status: CONTENT_STATUS.DRAFT,
    seo: {
      metaTitle: 'Doorstep Computer & IT Repair in Macherla | ServiceDunia',
      metaDescription: 'Schedule an on-site technician visit in Macherla for desktop, Wi-Fi router, printer, and basic laptop troubleshooting.',
      keywords: ['doorstep repair macherla', 'home computer service palnadu'],
      canonicalUrl: '/services/doorstep-repair',
    },
  },
  {
    division: 'Pickup and delivery',
    name: 'Pickup & Delivery',
    slug: 'pickup-delivery',
    description: 'Tracked workshop pickup and delivery for chip-level laptop, MacBook, and printer repairs in Macherla.',
    icon: '',
    status: CONTENT_STATUS.DRAFT,
    seo: {
      metaTitle: 'Device Pickup & Delivery Service Macherla | ServiceDunia',
      metaDescription: 'Convenient pickup and safe delivery for devices needing lab diagnostics in Macherla, Durgi, and Rentachintala.',
      keywords: ['laptop pickup macherla', 'repair delivery palnadu'],
      canonicalUrl: '/services/pickup-delivery',
    },
  },
  {
    division: 'Spare parts sales',
    name: 'Genuine Spare Parts',
    slug: 'spare-parts-sales',
    description: 'Model-matched laptop batteries, chargers, displays, keyboards, SSDs, RAM, and hinges supplied on inquiry.',
    icon: '',
    status: CONTENT_STATUS.DRAFT,
    seo: {
      metaTitle: 'Laptop & PC Spare Parts in Macherla | ServiceDunia',
      metaDescription: 'Order compatible batteries, power adapters, keyboards, SSDs, and RAM matched to your exact laptop model in Macherla.',
      keywords: ['laptop spare parts macherla', 'laptop battery charger palnadu'],
      canonicalUrl: '/services/spare-parts-sales',
    },
  },
  {
    division: 'Annual Maintenance Contracts',
    name: 'Annual Maintenance (AMC)',
    slug: 'annual-maintenance-contracts',
    description: 'Scheduled preventive servicing and priority IT breakdown support for schools, clinics, and offices.',
    icon: '',
    status: CONTENT_STATUS.DRAFT,
    seo: {
      metaTitle: 'Computer AMC Services in Macherla & Palnadu | ServiceDunia',
      metaDescription: 'Custom Annual Maintenance Contracts for computers, printers, networks, and CCTV systems in Macherla and Palnadu.',
      keywords: ['computer amc macherla', 'office it maintenance palnadu'],
      canonicalUrl: '/services/annual-maintenance-contracts',
    },
  },
  {
    division: 'CCTV installation and servicing',
    name: 'CCTV & Security Service',
    slug: 'cctv-service',
    description: 'HD/IP camera installation, DVR/NVR configuration, storage health checks, and remote viewing support.',
    icon: '',
    status: CONTENT_STATUS.DRAFT,
    seo: {
      metaTitle: 'CCTV Installation & Service in Macherla | ServiceDunia',
      metaDescription: 'Reliable CCTV camera installation, DVR/NVR repair, cabling, and phone view setup in Macherla and Palnadu.',
      keywords: ['cctv installation macherla', 'cctv repair palnadu'],
      canonicalUrl: '/services/cctv-service',
    },
  },
  {
    division: 'Mobile phone repair',
    name: 'Mobile Phone Repair',
    slug: 'mobile-phone-repair',
    description: 'Smartphone display, battery, charging connector, speaker, and software backup diagnostics in Macherla.',
    icon: '',
    status: CONTENT_STATUS.DRAFT,
    seo: {
      metaTitle: 'Mobile Phone Repair in Macherla | ServiceDunia',
      metaDescription: 'Screen, battery, charging port, and software diagnostics for Android and iPhone devices in Macherla, Palnadu.',
      keywords: ['mobile repair macherla', 'phone screen battery palnadu'],
      canonicalUrl: '/services/mobile-phone-repair',
    },
  },
  {
    division: 'Laptop rentals',
    name: 'Laptop Rentals',
    slug: 'laptop-rentals',
    description: 'Short-term and project-based laptop rentals for students, training centers, events, and local businesses.',
    icon: '',
    status: CONTENT_STATUS.DRAFT,
    seo: {
      metaTitle: 'Laptop Rentals in Macherla, Palnadu | ServiceDunia',
      metaDescription: 'Tested business and study laptops available for short-term and monthly rental inquiries in Macherla, Palnadu.',
      keywords: ['laptop rental macherla', 'rent laptop palnadu'],
      canonicalUrl: '/services/laptop-rentals',
    },
  },
];

module.exports = { LOCATION, SERVICEDUNIA_CATEGORIES };
