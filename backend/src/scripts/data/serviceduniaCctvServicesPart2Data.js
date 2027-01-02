const { CONTENT_STATUS, DEVICE_TYPES } = require('../../constants');
const { LOCATION } = require('./serviceduniaCategoriesData');
const { CCTV_BRANDS } = require('./serviceduniaCctvServicesData');

const f = (question, answer) => ({ question, answer });

const CCTV_SERVICES_PART2_SEED = [
  {
    title: 'CCTV System Upgrades & Additional Camera Expansion',
    slug: 'cctv-system-upgrade-camera-expansion-macherla',
    categorySlug: 'cctv-service',
    deviceTypes: [DEVICE_TYPES.CCTV],
    brandSlugs: CCTV_BRANDS,
    symptomKeys: ['cctv_no_video', 'cctv_power_cable_fault', 'storage_not_detected'],
    shortDescription: 'Add extra cameras, upgrade analog DVRs to HD/IP hybrid XVR/NVR, and expand recording retention.',
    description:
      'Expand an existing 4-channel or 8-channel surveillance setup cleanly. We audit remaining recorder channels, ' +
      'SMPS amperage or PoE port budget, existing coaxial/Cat6 cable health, and HDD capacity before adding new cameras.',
    price: 'Free Diagnosis',
    isPopular: false,
    status: CONTENT_STATUS.DRAFT,
    location: LOCATION,
    seo: {
      metaTitle: 'CCTV System Upgrade & Extra Camera Setup Macherla',
      metaDescription: 'Add extra CCTV cameras, upgrade from old DVR to XVR/NVR, and expand HDD storage retention safely in Macherla, Palnadu.',
      keywords: ['cctv upgrade macherla', 'add extra cctv camera', 'dvr to nvr upgrade'],
    },
    faqItems: [
      f('Can I add new cameras to my existing DVR or NVR?',
        'Yes, if unused channels remain on your recorder and your SMPS or PoE switch has sufficient power capacity; otherwise a larger-channel recorder or auxiliary PoE switch is quoted.'),
      f('Can an old analog DVR use modern HD or IP cameras?',
        'Older CVBS DVRs may not support 4MP/5MP HD-TVI/CVI or IP cameras; upgrading to a multi-format XVR or NVR often lets you reuse healthy cabling while improving clarity.'),
      f('Will adding higher-resolution cameras reduce my recording days?',
        'Yes. Higher megapixels increase bitrate; we calculate whether a larger surveillance HDD or H.265+ compression tuning is needed to preserve your target retention days.'),
    ],
  },
  {
    title: 'CCTV Mobile Remote Viewing & Network / PoE Configuration',
    slug: 'cctv-remote-viewing-network-setup-macherla',
    categorySlug: 'cctv-service',
    deviceTypes: [DEVICE_TYPES.CCTV, DEVICE_TYPES.NETWORKING],
    brandSlugs: CCTV_BRANDS,
    symptomKeys: ['cctv_remote_view_offline', 'wireless_fault'],
    shortDescription: 'P2P phone app setup, router LAN configuration, multi-phone sharing, and PoE network stability.',
    description:
      'Configure live viewing, playback, motion alerts, and multi-device access on Android and iOS phones for Hikvision, CP Plus, ' +
      'Dahua, EZVIZ, and TP-Link systems. Resolves "Device Offline" errors caused by router resets, DNS drops, or weak Wi-Fi.',
    price: 'Free Diagnosis',
    isPopular: false,
    status: CONTENT_STATUS.DRAFT,
    location: LOCATION,
    seo: {
      metaTitle: 'CCTV Mobile Remote View & Network Setup Macherla',
      metaDescription: 'Fix CCTV P2P offline errors, configure router LAN/DHCP, and enable secure mobile viewing on your phone in Macherla, Palnadu.',
      keywords: ['cctv mobile view setup macherla', 'cctv offline fix', 'dvr internet setup'],
    },
    faqItems: [
      f('Why does my CCTV mobile app show "Offline" after changing my Wi-Fi router?',
        'New routers often assign a different subnet or disable DHCP/UPnP; reconnecting the DVR/NVR LAN port and updating network gateway/DNS settings restores P2P viewing.'),
      f('Can multiple family members or store managers view the same CCTV feed?',
        'Yes. Authorised device sharing via the official brand app with individual user permissions avoids sharing the primary admin password.'),
      f('How do you secure remote CCTV viewing from unauthorized access?',
        'We enforce strong unique recorder passwords, disable unused guest accounts, update available firmware, and verify stream encryption settings.'),
    ],
  },
  {
    title: 'CCTV Cables, SMPS, Racks, Storage & PoE Accessories',
    slug: 'cctv-cables-smps-accessories-supply-macherla',
    categorySlug: 'cctv-service',
    deviceTypes: [DEVICE_TYPES.CCTV],
    brandSlugs: CCTV_BRANDS,
    symptomKeys: ['cctv_power_cable_fault', 'cctv_dvr_hdd_error', 'storage_not_detected'],
    shortDescription: '3+1 coaxial & Cat6 pure-copper cables, 12V SMPS, BNC/DC/RJ45 connectors, PoE switches, racks & HDDs.',
    description:
      'Compatible surveillance hardware and installation accessories matched to your camera count and distance: ' +
      '12V CCTV SMPS boxes, PoE switches & injectors, 3+1 coaxial & Cat6 cables, BNC/DC/RJ45 connectors, PVC junction boxes, racks, and surveillance HDDs.',
    price: 'Smart Quote',
    isPopular: false,
    status: CONTENT_STATUS.DRAFT,
    location: LOCATION,
    seo: {
      metaTitle: 'CCTV Cables, SMPS, PoE, Racks & Accessories Macherla',
      metaDescription: 'Enquire for CCTV 3+1 coaxial & Cat6 cables, 12V SMPS, BNC/DC connectors, PoE switches, DVR racks & surveillance HDDs in Macherla.',
      keywords: ['cctv accessories macherla', 'cctv smps bnc cable', 'poe switch surveillance hdd'],
    },
    faqItems: [
      f('Do generic CCTV accessories like PVC boxes and connectors require a brand?',
        'No. Generic consumables such as PVC junction boxes, BNC/DC pins, wall brackets, and standard racks are listed without forcing unnecessary brand selection.'),
      f('Why is a surveillance-rated HDD recommended instead of a regular desktop HDD?',
        'Surveillance drives are engineered for continuous 24x7 multi-stream video writes and thermal stability inside enclosed DVR/NVR chassis.'),
      f('Should I choose pure-copper Cat6/coaxial cable over cheaper CCA cable?',
        'For PoE IP runs and longer 12V DC distances, pure copper reduces voltage drop and video interference compared to copper-clad aluminum (CCA).'),
    ],
  },
  {
    title: 'CCTV Manufacturer & Installation Warranty Support',
    slug: 'cctv-warranty-support-claim-assistance-macherla',
    categorySlug: 'cctv-service',
    deviceTypes: [DEVICE_TYPES.CCTV],
    brandSlugs: CCTV_BRANDS,
    symptomKeys: ['no_power', 'cctv_no_video', 'cctv_dvr_hdd_error'],
    shortDescription: 'Guidance on manufacturer hardware warranty vs installation workmanship terms and claim verification.',
    description:
      'Clear assistance in Macherla for checking serial numbers, purchase invoices, power-surge or moisture exclusions, ' +
      'and isolating whether a fault is eligible for manufacturer RMA replacement or covered under agreed installation workmanship.',
    price: 'Free Diagnosis',
    isPopular: false,
    status: CONTENT_STATUS.DRAFT,
    location: LOCATION,
    seo: {
      metaTitle: 'CCTV Warranty Support & Claim Help in Macherla',
      metaDescription: 'Honest guidance on CCTV manufacturer warranty vs installation workmanship terms, fault isolation, and claim readiness in Macherla.',
      keywords: ['cctv warranty support macherla', 'cctv claim assistance palnadu'],
    },
    faqItems: [
      f('What is the difference between manufacturer warranty and installation warranty?',
        'Manufacturer warranty covers eligible hardware defects per the brand policy and invoice, whereas installation workmanship covers cabling, connectors, and mounting terms agreed with the installer.'),
      f('Does manufacturer warranty cover lightning, power surges, or physical water ingress?',
        'Typically no. Most manufacturers exclude burnt PCBs from electrical surges, improper adapters, cut cables, and physical/moisture damage; we inspect and clarify fault signs honestly.'),
      f('Can ServiceDunia guarantee official brand RMA approval?',
        'No. ServiceDunia is an independent centre and not an authorised brand service depot; final manufacturer warranty approval rests solely with the respective brand.'),
    ],
  },
];

module.exports = { CCTV_SERVICES_PART2_SEED };
