const { CONTENT_STATUS } = require('../../constants');
const { LOCATION } = require('./serviceduniaCategoriesData');

const SUPPORT_SERVICES_SEED = [
  {
    title: 'Home & Office Wi-Fi, LAN Networking & IT Support',
    slug: 'home-office-wifi-lan-networking-it-support',
    categorySlug: 'networking-it-support',
    shortDescription: 'Router configuration, CAT6 cabling, shared printers, NAS storage, and Windows OS/driver troubleshooting.',
    description:
      'Improve dead Wi-Fi zones, configure billing PCs on shared networks, crimp reliable CAT6 LAN runs, and resolve OS/driver or malware issues for shops, pharmacies, schools, and offices in Macherla and Palnadu.',
    price: 'Free Diagnosis',
    isPopular: false,
    status: CONTENT_STATUS.DRAFT,
    location: LOCATION,
    seo: {
      metaTitle: 'Wi-Fi, LAN & Business IT Support Macherla | ServiceDunia',
      metaDescription: 'Structured LAN cabling, router setup, shared office printing, and Windows IT support in Macherla, Palnadu.',
      keywords: ['networking setup macherla', 'office it support palnadu'],
    },
  },
  {
    title: 'Doorstep Computer, Wi-Fi & Printer Visit in Macherla',
    slug: 'doorstep-computer-wifi-printer-visit-macherla',
    categorySlug: 'doorstep-repair',
    shortDescription: 'Technician home or office visit for desktops, printers, Wi-Fi troubleshooting, and SSD/RAM upgrades.',
    description:
      'Avoid hauling bulky desktops or unplugging office printers. Our Macherla technician visits your premises for first-line hardware checks, software setup, printer driver fixes, and network troubleshooting.',
    price: 'Free Diagnosis',
    isPopular: true,
    status: CONTENT_STATUS.DRAFT,
    location: LOCATION,
    seo: {
      metaTitle: 'Doorstep Computer & Printer Repair Macherla | ServiceDunia',
      metaDescription: 'On-site doorstep technician visit in Macherla for desktop, Wi-Fi, printer, and CCTV troubleshooting.',
      keywords: ['doorstep laptop repair macherla', 'home pc technician palnadu'],
    },
  },
  {
    title: 'Workshop Pickup & Delivery for Repairs',
    slug: 'workshop-pickup-delivery-macherla-palnadu',
    categorySlug: 'pickup-delivery',
    shortDescription: 'Convenient device collection and tracked Job Sheet return across Macherla and nearby towns.',
    description:
      'Devices requiring ESD bench equipment or chip-level soldering are safely logged with a digital Job Sheet upon collection and delivered back once testing and approval checks are complete.',
    price: 'Inquiry',
    isPopular: false,
    status: CONTENT_STATUS.DRAFT,
    location: LOCATION,
    seo: {
      metaTitle: 'Laptop Pickup & Return Service in Macherla | ServiceDunia',
      metaDescription: 'Scheduled doorstep device pickup and return across Macherla, Durgi, Rentachintala, and Gurazala.',
      keywords: ['device pickup delivery macherla', 'repair pickup palnadu'],
    },
  },
  {
    title: 'Laptop & Desktop Genuine-Spec Spare Parts Inquiry',
    slug: 'laptop-desktop-spare-parts-inquiry-macherla',
    categorySlug: 'spare-parts-sales',
    shortDescription: 'Model-matched batteries, OEM power adapters, FHD displays, keyboards, SSDs, RAM, and hinges.',
    description:
      'Ordering the wrong charger wattage, screen connector pin count, or battery part code wastes money. Share your device model or service tag on WhatsApp and ServiceDunia verifies part compatibility before ordering.',
    price: 'Quote on Model',
    isPopular: false,
    status: CONTENT_STATUS.DRAFT,
    location: LOCATION,
    seo: {
      metaTitle: 'Laptop & Desktop Spare Parts Macherla | ServiceDunia',
      metaDescription: 'Verify and order matched laptop batteries, adapters, screens, keyboards, RAM, and SSDs in Macherla.',
      keywords: ['laptop spare parts macherla', 'laptop adapter battery palnadu'],
    },
  },
  {
    title: 'Annual Maintenance Contracts (AMC) for Businesses & Schools',
    slug: 'annual-maintenance-contract-amc-macherla-palnadu',
    categorySlug: 'annual-maintenance-contracts',
    shortDescription: 'Scheduled preventive checkups and priority breakdown support for computers, printers, and networks.',
    description:
      'Keep clinic reception systems, school labs, billing counters, and office PCs running smoothly year-round. AMC plans are tailored to system count and support response needs after an initial site audit.',
    price: 'Custom Quote',
    isPopular: false,
    status: CONTENT_STATUS.DRAFT,
    location: LOCATION,
    seo: {
      metaTitle: 'IT & Computer AMC Services in Macherla | ServiceDunia',
      metaDescription: 'Annual Maintenance Contracts for office PCs, printers, networks, and CCTV systems in Macherla and Palnadu.',
      keywords: ['computer amc macherla', 'office it contract palnadu'],
    },
  },
  {
    title: 'CCTV Camera Installation, DVR Repair & Mobile View Setup',
    slug: 'cctv-installation-dvr-repair-macherla',
    categorySlug: 'cctv-service',
    shortDescription: 'HD & IP security camera installation, DVR/NVR storage checks, no-video fixes, and phone viewing setup.',
    description:
      'End-to-end CCTV installation and troubleshooting for homes, godowns, medical shops, and commercial complexes in Macherla and Palnadu. Covers SMPS power boxes, BNC/RJ45 connectors, surveillance HDDs, and remote mobile alerts.',
    price: 'Free Diagnosis',
    isPopular: true,
    status: CONTENT_STATUS.DRAFT,
    location: LOCATION,
    seo: {
      metaTitle: 'CCTV Camera Installation & Repair Macherla | ServiceDunia',
      metaDescription: 'Complete HD/IP CCTV installation, DVR hard disk repair, cabling, and phone app setup in Macherla, Palnadu.',
      keywords: ['cctv camera installation macherla', 'cctv repair near me'],
    },
  },
  {
    title: 'Short-Term & Business Laptop Rentals in Macherla',
    slug: 'laptop-rentals-macherla-palnadu',
    categorySlug: 'laptop-rentals',
    shortDescription: 'Tested laptops available on inquiry for temporary office projects, exams, workshops, and students.',
    description:
      'Need reliable temporary laptops for an audit, training batch, or repair downtime? Message ServiceDunia with processor/RAM specs and duration to check local rental availability and terms.',
    price: 'Inquiry',
    isPopular: false,
    status: CONTENT_STATUS.DRAFT,
    location: LOCATION,
    seo: {
      metaTitle: 'Laptop Rentals in Macherla & Palnadu | ServiceDunia',
      metaDescription: 'Flexible short-term and monthly laptop rental inquiries for students and offices in Macherla, Palnadu.',
      keywords: ['laptop on rent macherla', 'laptop rental palnadu'],
    },
  },
];

module.exports = { SUPPORT_SERVICES_SEED };
