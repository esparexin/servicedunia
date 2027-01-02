const { CONTENT_STATUS, DEVICE_TYPES } = require('../../constants');
const { LOCATION } = require('./serviceduniaCategoriesData');

const CCTV_BRANDS = [
  'hikvision',
  'cp-plus',
  'dahua',
  'uniview',
  'ezviz',
  'hi-focus',
  'trueview',
  'reolink',
  'godrej',
  'secureye',
  'tp-link',
  'd-link',
];

const f = (question, answer) => ({ question, answer });

const CCTV_SERVICES_SEED = [
  {
    title: 'Residential & Commercial CCTV Camera Installation in Macherla',
    slug: 'cctv-installation-dvr-repair-macherla',
    categorySlug: 'cctv-service',
    deviceTypes: [DEVICE_TYPES.CCTV],
    brandSlugs: CCTV_BRANDS,
    symptomKeys: ['cctv_no_video', 'cctv_power_cable_fault', 'cctv_remote_view_offline'],
    shortDescription: 'Analog HD, IP/PoE, Wi-Fi & 4G CCTV installation for homes, shops, schools, and godowns in Macherla.',
    description:
      'Structured indoor and outdoor CCTV installation across Macherla and Palnadu covering camera placement planning, ' +
      'Analog HD (BNC + 3+1 coaxial), IP network (Cat6 + PoE), Wi-Fi, and 4G SIM cameras, DVR/NVR setup, and mobile viewing.',
    price: 'Site Quote',
    isPopular: true,
    status: CONTENT_STATUS.DRAFT,
    location: LOCATION,
    seo: {
      metaTitle: 'CCTV Camera Installation in Macherla, Palnadu',
      metaDescription: 'Residential & commercial Analog HD, IP/PoE, and Wi-Fi CCTV installation with cabling, DVR/NVR setup & mobile view in Macherla.',
      keywords: ['cctv camera installation macherla', 'cctv installation palnadu', 'ip camera setup macherla'],
    },
    faqItems: [
      f('Which camera types do you install for homes and shops in Macherla?',
        'We install Analog HD dome and bullet cameras with DVR/XVR, wired IP/PoE cameras with NVR, and standalone Wi-Fi or 4G SIM cameras depending on site cabling and coverage needs.'),
      f('Is cabling, SMPS, and PVC junction box work included in installation planning?',
        'Yes. Every quote accounts for required coaxial or Cat6 cable runs, BNC/DC or RJ45 connectors, 12V SMPS or PoE switching, PVC boxes, and recorder rack placement.'),
      f('How do I request a CCTV installation estimate?',
        'Select cameras and recorders in our Smart Quote catalogue or share your property layout on WhatsApp for an itemized discussion and site check.'),
    ],
  },
  {
    title: 'CCTV Camera Sales & System Package Enquiries',
    slug: 'cctv-camera-sales-consultation-macherla',
    categorySlug: 'cctv-service',
    deviceTypes: [DEVICE_TYPES.CCTV],
    brandSlugs: CCTV_BRANDS,
    symptomKeys: ['cctv_no_video', 'cctv_night_vision_fault'],
    shortDescription: 'Product enquiries for Analog HD, IP, Wi-Fi & PTZ cameras, DVRs, NVRs, and compatible bundles.',
    description:
      'Compare 2MP, 4MP, 5MP, and 8MP cameras, dome/bullet/PTZ form factors, night-vision options, and 4/8/16/32-channel recorders ' +
      'through the ServiceDunia Smart Quote workflow. Final pricing, availability, and delivery terms are confirmed between buyer and seller.',
    price: 'Smart Quote',
    isPopular: true,
    status: CONTENT_STATUS.DRAFT,
    location: LOCATION,
    seo: {
      metaTitle: 'CCTV Camera Sales & Package Quotes in Macherla',
      metaDescription: 'Enquire for Hikvision, CP Plus, Dahua, Uniview, EZVIZ & generic CCTV cameras, DVR/NVR kits, and accessories via Smart Quote.',
      keywords: ['cctv camera sales macherla', 'cctv quote palnadu', 'buy cctv camera macherla'],
    },
    faqItems: [
      f('Does submitting a Smart Quote request confirm an order or price?',
        'No. Smart Quote is an enquiry and estimation workflow only; final pricing, stock availability, and commercial terms are confirmed directly between customer and seller.'),
      f('Can I request unbranded or generic CCTV accessories in a quote?',
        'Yes. Generic items like PVC boxes, BNC/DC connectors, coaxial rolls, and racks do not require a brand and can be added from the catalogue or as unlisted items.'),
      f('Can you help match camera resolution with the right DVR or NVR?',
        'Yes. We verify camera connectivity (BNC vs IP), resolution limits, channel count, and power supply sizing before finalizing your quote.'),
    ],
  },
  {
    title: 'CCTV Camera, DVR, NVR & XVR Repair Service',
    slug: 'cctv-camera-dvr-nvr-repair-macherla',
    categorySlug: 'cctv-service',
    deviceTypes: [DEVICE_TYPES.CCTV],
    brandSlugs: CCTV_BRANDS,
    symptomKeys: ['no_power', 'cctv_no_video', 'cctv_dvr_hdd_error', 'cctv_night_vision_fault', 'storage_not_detected', 'power_button_fault'],
    shortDescription: 'Diagnostics for no-video channels, DVR/NVR beeping, HDD errors, night vision faults, and dead recorders.',
    description:
      'Targeted troubleshooting in Macherla for black or flickering camera feeds, DVR/NVR power board faults, continuous storage error beeps, ' +
      'corrupted surveillance hard disks, dead IR night vision LEDs, and oxidized outdoor connections.',
    price: 'Free Diagnosis',
    isPopular: true,
    status: CONTENT_STATUS.DRAFT,
    location: LOCATION,
    seo: {
      metaTitle: 'CCTV Camera, DVR & NVR Repair in Macherla',
      metaDescription: 'Fix CCTV no-video faults, DVR/NVR beeping, surveillance HDD errors, SMPS failures & IR night vision issues in Macherla, Palnadu.',
      keywords: ['cctv repair macherla', 'dvr repair palnadu', 'cctv no video fix'],
    },
    faqItems: [
      f('Why do multiple CCTV cameras go black at night even though they work during daytime?',
        'When IR LEDs turn on after dark, current draw spikes; a weak 12V SMPS power supply or corroded DC/BNC joint often drops voltage and blanks those channels.'),
      f('Why is my DVR or NVR beeping continuously?',
        'Continuous DVR/NVR beeping usually indicates an undetected or failing surveillance HDD, disk full/write error, or video loss alarm. We test drive SMART health before replacement.'),
      f('Can important CCTV footage be checked if a surveillance hard disk fails?',
        'Avoid formatting or overwriting the drive. Bring the DVR/NVR or HDD for read-only health inspection so readable recording blocks can be evaluated safely.'),
    ],
  },
  {
    title: 'CCTV Preventive Maintenance & Annual Contracts (AMC)',
    slug: 'cctv-maintenance-amc-macherla',
    categorySlug: 'cctv-service',
    deviceTypes: [DEVICE_TYPES.CCTV],
    brandSlugs: CCTV_BRANDS,
    symptomKeys: ['cctv_no_video', 'cctv_dvr_hdd_error', 'cctv_power_cable_fault', 'cctv_remote_view_offline'],
    shortDescription: 'Scheduled CCTV health checks, lens cleaning, HDD retention audits, and business AMC support.',
    description:
      'Prevent silent recording gaps at shops, medical stores, petrol bunks, schools, apartments, and godowns in Macherla and Palnadu. ' +
      'Covers periodic HDD recording playback verification, SMPS load checks, connector weatherproofing, and camera angle/lens upkeep.',
    price: 'Custom Quote',
    isPopular: false,
    status: CONTENT_STATUS.DRAFT,
    location: LOCATION,
    seo: {
      metaTitle: 'CCTV Maintenance & AMC Services in Macherla',
      metaDescription: 'Preventive CCTV maintenance and Annual Maintenance Contracts for DVR/NVR health, SMPS, cabling & playback reliability in Macherla.',
      keywords: ['cctv amc macherla', 'cctv maintenance palnadu', 'cctv servicing'],
    },
    faqItems: [
      f('What is checked during a preventive CCTV maintenance visit?',
        'We inspect live and playback footage on every channel, surveillance HDD SMART status, retention days, 12V SMPS/PoE voltage, BNC/RJ45 joints, time sync, and mobile viewing.'),
      f('Why does a CCTV system stop recording without warning?',
        'Common causes include a worn surveillance HDD, loose SATA cable, power surge damaging the 12V adapter, or accidental recording schedule changes.'),
      f('How is CCTV AMC coverage scoped for a business or school?',
        'AMC scope, visit frequency, and response terms are tailored to camera count, site layout, and hardware condition after an initial inspection.'),
    ],
  },
];

module.exports = { CCTV_BRANDS, CCTV_SERVICES_SEED };
