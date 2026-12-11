const { CONTENT_STATUS, DEVICE_TYPES } = require('../../constants');
const { LOCATION } = require('./serviceduniaCategoriesData');
const { CATEGORY_FAQS } = require('./serviceduniaCategoryFaqsData');

const mb = ({ metaTitle, metaDescription, keywords, ...cfg }) => ({
  categorySlug: 'macbook-repair',
  deviceTypes: [DEVICE_TYPES.MACBOOK],
  brandSlugs: ['apple'],
  supportedModelFamilies: ['MacBook Air', 'MacBook Pro'],
  price: 'Free Diagnosis',
  isPopular: false,
  status: CONTENT_STATUS.DRAFT,
  location: LOCATION,
  seo: { metaTitle, metaDescription, keywords },
  ...cfg,
  faqItems: CATEGORY_FAQS[cfg.slug] || cfg.faqItems || [],
});

const MACBOOK_SERVICES_SEED = [
  mb({
    title: 'MacBook Battery, MagSafe & USB-C Charging Repair',
    slug: 'macbook-battery-magsafe-usbc-charging-repair',
    symptomKeys: ['not_charging', 'battery_drain', 'no_power'],
    isPopular: true,
    shortDescription: 'Swollen MacBook battery replacement, MagSafe port service, and USB-C PD charging diagnostics.',
    description:
      'Complete power and charging inspection for MacBook Air and MacBook Pro: battery cycle and swelling checks, ' +
      'MagSafe connector cleaning or replacement, and USB-C Thunderbolt charging rail testing.',
    metaTitle: 'MacBook Battery & Charging Repair Macherla | ServiceDunia',
    metaDescription: 'MacBook Air and Pro battery replacement, MagSafe and USB-C charging port repair in Macherla, Palnadu.',
    keywords: ['macbook battery replacement macherla', 'macbook usb c charging repair', 'magsafe repair palnadu'],
    faqItems: [{ question: 'Should I keep using a MacBook with a raised trackpad?', answer: 'No. A tight trackpad or uneven bottom cover often signals battery swelling; power off and bring it for safe battery inspection.' }],
  }),
  mb({
    title: 'MacBook Retina Display & Screen Replacement',
    slug: 'macbook-retina-display-screen-replacement-macherla',
    symptomKeys: ['display_damage', 'no_display'],
    isPopular: true,
    shortDescription: 'Cracked Retina LCD, True Tone assembly, flexgate backlight, and flicker diagnostics.',
    description:
      'Model-matched Retina and Liquid Retina display replacement for Intel and M-series MacBooks: cracked panel swaps, ' +
      'backlight flicker and stage-light cable diagnosis, and external monitor verification before ordering parts.',
    metaTitle: 'MacBook Retina Screen Replacement Macherla | ServiceDunia',
    metaDescription: 'MacBook Air and Pro Retina display, backlight, and screen assembly replacement in Macherla, Palnadu.',
    keywords: ['macbook screen replacement macherla', 'macbook retina display repair palnadu'],
  }),
  mb({
    title: 'MacBook Keyboard, Trackpad & Hinge Repair',
    slug: 'macbook-keyboard-trackpad-hinge-repair-macherla',
    symptomKeys: ['keyboard_fault', 'hinge_body_port'],
    shortDescription: 'Unresponsive keys, Force Touch trackpad, flex cable, and display hinge alignment repair.',
    description:
      'Restore reliable typing and cursor control on MacBook Air and MacBook Pro: non-responsive key or keyboard assembly swaps, ' +
      'Force Touch trackpad and ribbon cable service, and loose or creaking screen hinge alignment.',
    metaTitle: 'MacBook Keyboard & Trackpad Repair Macherla | ServiceDunia',
    metaDescription: 'MacBook keyboard replacement, Force Touch trackpad, and hinge repair in Macherla, Palnadu.',
    keywords: ['macbook keyboard repair macherla', 'macbook trackpad repair palnadu'],
  }),
  mb({
    title: 'MacBook Overheating, Fan & Thermal Service',
    slug: 'macbook-overheating-fan-thermal-service-macherla',
    symptomKeys: ['overheating', 'slow_performance', 'frequent_restart'],
    shortDescription: 'Internal dust clearing, cooling fan replacement, and thermal paste renewal for MacBooks.',
    description:
      'Prevent thermal throttling and loud fan noise during video calls or rendering: internal heatsink dust cleanup, ' +
      'noisy fan replacement, and fresh thermal compound application verified under load.',
    metaTitle: 'MacBook Cooling & Fan Service Macherla | ServiceDunia',
    metaDescription: 'Fix MacBook overheating, noisy fans, and thermal throttling in Macherla, Palnadu.',
    keywords: ['macbook overheating service macherla', 'macbook fan cleaning palnadu'],
  }),
  mb({
    title: 'MacBook Liquid Spill & Corrosion Cleaning',
    slug: 'macbook-liquid-spill-corrosion-repair-macherla',
    symptomKeys: ['liquid_damage', 'no_power', 'not_charging'],
    isSpecialist: true,
    shortDescription: 'Urgent battery disconnect, internal spill cleaning, and logic board corrosion inspection.',
    description:
      'Immediate power-disconnected spill triage for MacBook Air and Pro: battery isolation, board-level corrosion cleanup, ' +
      'keyboard and trackpad connector checks, and transparent repair feasibility quotes.',
    metaTitle: 'MacBook Liquid Spill Repair in Macherla | ServiceDunia',
    metaDescription: 'Fast liquid spill triage and corrosion cleanup for MacBook Air and Pro in Macherla, Palnadu.',
    keywords: ['macbook water damage macherla', 'macbook liquid spill repair palnadu'],
  }),
  mb({
    title: 'MacBook macOS Recovery & SSD Data Backup',
    slug: 'macbook-macos-recovery-ssd-data-backup-macherla',
    symptomKeys: ['boot_failure', 'data_loss', 'slow_performance'],
    shortDescription: 'macOS reinstall, startup folder-question-mark fixes, Time Machine backup, and file rescue.',
    description:
      'Software and storage troubleshooting for Apple MacBooks: macOS recovery and reinstall without wiping authorized user folders when accessible, ' +
      'flashing question-mark boot checks, and pre-repair Time Machine or external SSD backup.',
    metaTitle: 'MacBook macOS Recovery & Backup Macherla | ServiceDunia',
    metaDescription: 'macOS reinstall, boot error recovery, and safe MacBook SSD backup in Macherla, Palnadu.',
    keywords: ['macos recovery macherla', 'macbook data backup palnadu'],
  }),
];

module.exports = { MACBOOK_SERVICES_SEED };
