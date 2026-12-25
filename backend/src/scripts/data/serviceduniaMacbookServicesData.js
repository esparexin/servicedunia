const { CONTENT_STATUS, DEVICE_TYPES } = require('../../constants');
const { LOCATION } = require('./serviceduniaCategoriesData');
const { CATEGORY_FAQS } = require('./serviceduniaCategoryFaqsData');
const { LAPTOP_EXTRA_FAQS } = require('./serviceduniaLaptopExtraFaqsData');

const MACBOOK_FAQS = { ...CATEGORY_FAQS, ...LAPTOP_EXTRA_FAQS };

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
  faqItems: MACBOOK_FAQS[cfg.slug] || cfg.faqItems || [],
});

const MACBOOK_SERVICES_SEED = [
  mb({
    title: 'MacBook Battery, MagSafe & USB-C Charging Repair',
    slug: 'macbook-battery-magsafe-usbc-charging-repair',
    symptomKeys: ['not_charging', 'battery_drain', 'no_power', 'charging_ic_port'],
    isPopular: true,
    shortDescription: 'Swollen MacBook battery replacement, MagSafe port service, and USB-C PD charging IC diagnostics.',
    description:
      'Complete power and charging inspection for MacBook Air and MacBook Pro: battery cycle and swelling checks, ' +
      'MagSafe connector cleaning or replacement, and USB-C Thunderbolt charging IC and rail testing.',
    metaTitle: 'MacBook Battery & Charging Repair Macherla | ServiceDunia',
    metaDescription: 'MacBook Air and Pro battery replacement, MagSafe and USB-C charging port repair in Macherla, Palnadu.',
    keywords: ['macbook battery replacement macherla', 'macbook usb c charging repair', 'magsafe repair palnadu'],
  }),
  mb({
    title: 'MacBook Retina Display & Screen Replacement',
    slug: 'macbook-retina-display-screen-replacement-macherla',
    symptomKeys: ['display_damage', 'no_display'],
    isPopular: true,
    shortDescription: 'Cracked Retina LCD, Liquid Retina assembly, black/white screen, vertical lines, and flexgate diagnostics.',
    description:
      'Model-matched Retina and Liquid Retina display replacement for Intel and M-series MacBooks: cracked panel swaps, ' +
      'black or white screen, vertical display lines, True Tone, backlight flicker, and stage-light flex cable diagnosis.',
    metaTitle: 'MacBook Retina Screen Replacement Macherla | ServiceDunia',
    metaDescription: 'MacBook Air and Pro Retina display, backlight, and screen assembly replacement in Macherla, Palnadu.',
    keywords: ['macbook screen replacement macherla', 'macbook retina display repair palnadu'],
  }),
  mb({
    title: 'MacBook Keyboard & Force Touch Trackpad Repair',
    slug: 'macbook-keyboard-trackpad-hinge-repair-macherla',
    symptomKeys: ['keyboard_fault', 'power_button_fault'],
    shortDescription: 'Unresponsive keys, backlit keyboard swaps, Force Touch trackpad, click, and flex cable repair.',
    description:
      'Restore reliable typing and cursor control on MacBook Air and MacBook Pro: non-responsive key or keyboard assembly swaps, ' +
      'Force Touch trackpad, haptic click, and ribbon cable service verified against battery swelling first.',
    metaTitle: 'MacBook Keyboard & Trackpad Repair Macherla | ServiceDunia',
    metaDescription: 'MacBook keyboard replacement, Force Touch trackpad, and flex cable repair in Macherla, Palnadu.',
    keywords: ['macbook keyboard repair macherla', 'macbook trackpad repair palnadu'],
  }),
  mb({
    title: 'MacBook Hinge, Lid & Unibody Casing Repair',
    slug: 'macbook-hinge-body-top-case-repair-macherla',
    symptomKeys: ['hinge_body_port'],
    shortDescription: 'MacBook display hinge alignment, LCD bezel, top case, palm rest, and bottom cover service.',
    description:
      'Mechanical casing and hinge service for MacBook Air and MacBook Pro: loose or clicking screen hinge adjustment, ' +
      'cracked display bezel and lid housing restoration, top-case/palm-rest swaps, and dented bottom-cover alignment.',
    metaTitle: 'MacBook Hinge & Body Casing Repair Macherla | ServiceDunia',
    metaDescription: 'MacBook display hinge alignment, top case, palm rest, and bottom cover service in Macherla, Palnadu.',
    keywords: ['macbook hinge repair macherla', 'macbook top case bottom cover palnadu'],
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
    title: 'MacBook USB-C, Thunderbolt, HDMI & Wi-Fi Repair',
    slug: 'macbook-ports-usbc-thunderbolt-wifi-repair-macherla',
    symptomKeys: ['hinge_body_port', 'wireless_fault', 'charging_ic_port'],
    shortDescription: 'USB-C and Thunderbolt I/O board repair, HDMI, SD card reader, audio jack, Wi-Fi, and Bluetooth service.',
    description:
      'Connectivity servicing for Intel and M-series MacBooks: USB-C/Thunderbolt port and I/O flex-board replacement, ' +
      'HDMI and SD slot checks on MacBook Pro, 3.5mm audio jack repair, and Wi-Fi/Bluetooth antenna troubleshooting.',
    metaTitle: 'MacBook USB-C, Ports & Wi-Fi Repair Macherla | ServiceDunia',
    metaDescription: 'MacBook USB-C Thunderbolt ports, HDMI, SD slot, audio jack, Wi-Fi, and Bluetooth repair in Macherla.',
    keywords: ['macbook usb c port repair macherla', 'macbook wifi bluetooth repair palnadu'],
  }),
  mb({
    title: 'MacBook Speaker, Webcam & Microphone Repair',
    slug: 'macbook-speaker-webcam-microphone-repair-macherla',
    symptomKeys: ['audio_webcam_fault'],
    shortDescription: 'Crackling MacBook speaker replacement, FaceTime camera detection, mic array, and flex cable checks.',
    description:
      'Built-in audio and camera repair for MacBook Air and MacBook Pro: distorted or silent speaker replacement, ' +
      'FaceTime HD camera detection checks, and internal microphone array diagnostics.',
    metaTitle: 'MacBook Speaker, Webcam & Mic Repair Macherla | ServiceDunia',
    metaDescription: 'Fix crackling MacBook speakers, FaceTime webcam, and internal microphone issues in Macherla, Palnadu.',
    keywords: ['macbook speaker replacement macherla', 'macbook webcam mic repair palnadu'],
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
    title: 'MacBook macOS Recovery, SSD Check & Data Backup',
    slug: 'macbook-macos-recovery-ssd-data-backup-macherla',
    symptomKeys: ['boot_failure', 'data_loss', 'slow_performance', 'bios_firmware_error'],
    shortDescription: 'macOS reinstall, startup folder error fixes, legacy Intel SSD check, and FileVault-safe Time Machine backup.',
    description:
      'Software and storage troubleshooting for Apple MacBooks: macOS recovery and DFU/firmware checks, ' +
      'flashing question-mark boot troubleshooting, legacy Intel SSD upgrade verification (M-series/T2 SSDs are soldered), and pre-repair Time Machine backup.',
    metaTitle: 'MacBook macOS Recovery & Backup Macherla | ServiceDunia',
    metaDescription: 'macOS reinstall, boot error recovery, legacy Intel SSD check, and safe MacBook backup in Macherla.',
    keywords: ['macos recovery macherla', 'macbook data backup palnadu'],
  }),
];

module.exports = { MACBOOK_SERVICES_SEED };
