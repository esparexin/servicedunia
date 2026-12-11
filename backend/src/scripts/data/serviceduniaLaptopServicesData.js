const { CONTENT_STATUS, DEVICE_TYPES } = require('../../constants');
const { LOCATION } = require('./serviceduniaCategoriesData');
const { LAPTOP_FAQS } = require('./serviceduniaLaptopFaqsData');

const CORE_LAPTOP_BRANDS = ['dell', 'hp', 'lenovo', 'asus', 'acer', 'msi', 'samsung', 'microsoft', 'lg'];
const EXTENDED_LAPTOP_BRANDS = [
  ...CORE_LAPTOP_BRANDS,
  'toshiba-dynabook',
  'fujitsu',
  'sony-vaio',
  'xiaomi-redmi',
  'honor',
  'realme',
  'razer',
  'gigabyte',
];

const UPGRADABLE_RAM_SSD_FAMILIES = [
  'Inspiron', 'Latitude', 'Vostro', 'Precision', 'Alienware',
  'Pavilion', 'EliteBook', 'ProBook', 'Victus', 'Omen',
  'IdeaPad', 'ThinkPad', 'ThinkBook', 'Legion', 'LOQ',
  'VivoBook', 'ROG', 'TUF Gaming', 'Aspire', 'Nitro', 'Predator', 'TravelMate',
  'GF / Cyborg', 'Katana', 'Lifebook',
];

const SCREEN_FAMILIES = [
  'Inspiron', 'Latitude', 'Vostro', 'XPS', 'Precision', 'Alienware',
  'Pavilion', 'Victus', 'Omen', 'ThinkPad', 'IdeaPad', 'Legion', 'LOQ',
  'VivoBook', 'ROG', 'TUF Gaming', 'Aspire', 'Nitro', 'Predator',
];

const GAMING_WORKSTATION_FAMILIES = [
  'Precision', 'Alienware', 'Victus', 'Omen', 'Legion', 'LOQ',
  'ROG', 'TUF Gaming', 'Nitro', 'Predator', 'GF / Cyborg', 'Katana', 'ThinkPad',
];

const svc = ({ metaTitle, metaDescription, keywords, ...cfg }) => ({
  categorySlug: 'laptop-repair',
  deviceTypes: [DEVICE_TYPES.LAPTOP],
  brandSlugs: EXTENDED_LAPTOP_BRANDS,
  price: 'Free Diagnosis',
  isPopular: false,
  status: CONTENT_STATUS.DRAFT,
  location: LOCATION,
  seo: { metaTitle, metaDescription, keywords },
  ...cfg,
  faqItems: LAPTOP_FAQS[cfg.slug] || cfg.faqItems || [],
});

const LAPTOP_SERVICES_SEED = [
  svc({
    title: 'Laptop Diagnosis & Health Check in Macherla',
    slug: 'laptop-diagnosis-health-check-macherla',
    supportedModelFamilies: [...GAMING_WORKSTATION_FAMILIES, 'Inspiron', 'Latitude', 'Pavilion', 'VivoBook', 'Aspire'],
    symptomKeys: ['no_power', 'no_display', 'slow_performance', 'frequent_restart'],
    isPopular: true,
    shortDescription: 'Free full health check for no-power, black-screen, slow performance, and random shutdown issues.',
    description:
      'Complete bench diagnosis in Macherla before repair: no-power check, black-screen isolation, slow laptop check, ' +
      'random shutdown and restart troubleshooting, and gaming crash tests under load with itemized approval quotes.',
    metaTitle: 'Laptop Diagnosis & Health Check in Macherla | ServiceDunia',
    metaDescription: 'Free laptop health check for dead, black-screen, slow, and auto-restarting laptops in Macherla, Palnadu.',
    keywords: ['laptop diagnosis macherla', 'no power laptop check palnadu'],
    faqItems: [{ question: 'Do I pay if no fault is repairable or I skip repair?', answer: 'No. Standard physical inspection and diagnosis carry no repair fee if you decline.' }],
  }),
  svc({
    title: 'Laptop Battery, Charger & DC Jack Repair',
    slug: 'laptop-battery-charger-dc-jack-repair',
    supportedModelFamilies: ['Inspiron', 'Latitude', 'Vostro', 'Pavilion', 'ProBook', 'IdeaPad', 'ThinkPad', 'VivoBook', 'Aspire', 'Modern'],
    symptomKeys: ['not_charging', 'battery_drain', 'no_power'],
    isPopular: true,
    shortDescription: 'Battery and swollen battery replacement, charger checks, DC/USB-C charging repair, and power buttons.',
    description:
      'Power checks covering battery health, swollen battery replacement, charger testing and replacement, DC jack replacement, ' +
      'supported USB-C PD charging repair, power button repair, and charging circuit checks verified against model specs.',
    metaTitle: 'Laptop Battery & Charging Repair in Macherla | ServiceDunia',
    metaDescription: 'Swollen laptop battery replacement, charger checks, USB-C and DC jack port repair in Macherla, Palnadu.',
    keywords: ['laptop battery replacement macherla', 'laptop charging port repair palnadu'],
    faqItems: [{ question: 'Can every USB-C port charge a laptop?', answer: 'No. Some models only support data on USB-C; we check Power Delivery support before repair.' }],
  }),
  svc({
    title: 'Laptop Screen & Display Replacement in Macherla',
    slug: 'laptop-screen-display-replacement-macherla',
    supportedModelFamilies: SCREEN_FAMILIES,
    symptomKeys: ['display_damage', 'no_display'],
    isPopular: true,
    shortDescription: 'LCD, LED-backlit and OLED panel replacement, touchscreen assemblies, eDP cables, and high-refresh screens.',
    description:
      'Matched LCD, LED-backlit LCD and OLED screen replacement, touchscreen repair/replacement, eDP display cable fixes, ' +
      'backlight and flicker/lines diagnosis, external monitor tests, 120Hz–240Hz gaming panels, and Dell Inspiron/Latitude/Vostro/XPS options.',
    metaTitle: 'Laptop Screen Replacement in Macherla | ServiceDunia',
    metaDescription: 'Laptop LCD, OLED, touchscreen, display cable, and 144Hz panel replacement across Macherla, Palnadu.',
    keywords: ['laptop screen replacement macherla', 'dell laptop screen replacement macherla'],
    faqItems: [{ question: 'Can glued touchscreens swap only glass?', answer: 'Many glued touchscreen assemblies require matched LCD-plus-digitizer modules verified before ordering.' }],
  }),
  svc({
    title: 'Laptop Motherboard Diagnostics & Repair in Macherla',
    slug: 'chip-level-laptop-motherboard-repair-macherla',
    brandSlugs: [...CORE_LAPTOP_BRANDS, 'toshiba-dynabook', 'fujitsu', 'sony-vaio'],
    symptomKeys: ['no_power', 'frequent_restart', 'no_display'],
    isSpecialist: true,
    isPopular: true,
    shortDescription: 'Motherboard diagnosis, component-level repair, board replacement, BIOS/UEFI recovery, and GPU checks.',
    description:
      'Structured motherboard troubleshooting in Macherla: power-rail and short-circuit diagnosis, component-level repair or board replacement, ' +
      'BIOS or UEFI recovery and firmware updates, and graphics diagnosis where parts and schematics permit.',
    metaTitle: 'Laptop Motherboard Repair in Macherla | ServiceDunia',
    metaDescription: 'Laptop motherboard diagnosis, BIOS/UEFI recovery, graphics checks, and board replacement in Macherla, Palnadu.',
    keywords: ['laptop motherboard repair macherla', 'bios recovery laptop palnadu'],
    faqItems: [{ question: 'Are damaged GPUs always repairable?', answer: 'Severe die failure may require full board replacement rather than component repair; confirmed after testing.' }],
  }),
  svc({
    title: 'Laptop Keyboard & Touchpad Replacement',
    slug: 'laptop-keyboard-trackpad-hinge-repair',
    symptomKeys: ['keyboard_fault'],
    isPopular: true,
    shortDescription: 'Keyboard replacement, stuck or damaged key repair, backlight fixes, touchpad and ribbon cable repair.',
    description:
      'Input service covering keyboard replacement, stuck or damaged key repair where practical, keyboard backlight fixes, ' +
      'touchpad replacement, and touchpad button or flex cable repair after checking riveted palm-rest compatibility.',
    metaTitle: 'Laptop Keyboard & Touchpad Repair in Macherla | ServiceDunia',
    metaDescription: 'Laptop keyboard, backlit key, and touchpad replacement with ribbon cable checks in Macherla, Palnadu.',
    keywords: ['laptop keyboard replacement macherla', 'laptop touchpad repair palnadu'],
  }),
  svc({
    title: 'Laptop Hinge, Lid & Body Casing Repair',
    slug: 'laptop-hinge-body-casing-repair-macherla',
    symptomKeys: ['hinge_body_port'],
    shortDescription: 'Hinge repair and replacement, broken hinge mounts, display lids, bezels, palm-rests, and bottom covers.',
    description:
      'Structural casing repair for cracked or stiff laptops: hinge repair and replacement, broken hinge mount restoration, ' +
      'and model-matched display lid, LCD bezel, palm-rest, and bottom cover replacement so hinges stay smooth.',
    metaTitle: 'Laptop Hinge & Body Casing Repair Macherla | ServiceDunia',
    metaDescription: 'Broken laptop hinge mount repair, lid, bezel, palm-rest, and bottom cover replacement in Macherla, Palnadu.',
    keywords: ['laptop hinge repair macherla', 'broken laptop body repair palnadu'],
  }),
  svc({
    title: 'Laptop Overheating, Fan & Cooling Service',
    slug: 'laptop-overheating-fan-liquid-spill-service',
    supportedModelFamilies: [...GAMING_WORKSTATION_FAMILIES, 'Inspiron', 'Pavilion', 'VivoBook', 'Aspire'],
    symptomKeys: ['overheating', 'slow_performance', 'frequent_restart'],
    isPopular: true,
    shortDescription: 'Overheating diagnosis, internal dust cleaning, fan replacement, heatsink and thermal paste service.',
    description:
      'Prevent thermal throttling across standard, gaming, and workstation laptops: overheating diagnosis under load, ' +
      'internal dust cleaning, cooling fan cleaning/replacement, heatsink servicing, and thermal paste and pad renewal.',
    metaTitle: 'Laptop Cooling, Fan & Overheating Repair Macherla | ServiceDunia',
    metaDescription: 'Laptop fan replacement, dust cleanup, thermal paste renewal, and gaming throttling service in Macherla.',
    keywords: ['laptop overheating clean macherla', 'gaming laptop cooling service palnadu'],
  }),
  svc({
    title: 'Laptop RAM & SSD Storage Upgrade in Macherla',
    slug: 'laptop-ram-ssd-storage-upgrade-macherla',
    supportedModelFamilies: UPGRADABLE_RAM_SSD_FAMILIES,
    symptomKeys: ['slow_performance', 'storage_not_detected'],
    isPopular: true,
    shortDescription: 'RAM, HDD, SATA/M.2 SATA and NVMe SSD upgrades, compatibility checks, disk cloning, and OS migration.',
    description:
      'Compatible speed upgrades: RAM upgrade and replacement, HDD swap, SATA/M.2 SATA and PCIe NVMe SSD upgrades, slot checks, ' +
      'and disk cloning/migration. Soldered-LPDDR models (XPS, Yoga, Swift, Surface Laptop/Pro, Gram, Galaxy Book) are verified first.',
    metaTitle: 'Laptop RAM & SSD Upgrade in Macherla | ServiceDunia',
    metaDescription: 'Compatible laptop RAM, NVMe/SATA SSD upgrades, disk cloning, and migration in Macherla, Palnadu.',
    keywords: ['laptop ssd upgrade macherla', 'laptop ram upgrade palnadu'],
    faqItems: [{ question: 'Can all thin laptops upgrade RAM?', answer: 'No. Slim models with soldered LPDDR memory cannot add RAM; we verify slot count and max capacity first.' }],
  }),
  svc({
    title: 'Laptop Ports, Wi-Fi & Bluetooth Repair',
    slug: 'laptop-ports-wifi-connectivity-repair-macherla',
    symptomKeys: ['hinge_body_port', 'wireless_fault'],
    shortDescription: 'USB-A/USB-C, HDMI, DisplayPort, headphone jack, LAN, SD reader, Wi-Fi card, and antenna repair.',
    description:
      'Restore physical ports and wireless links: USB-A and USB-C repair, HDMI/DisplayPort checks, headphone jack repair, ' +
      'Ethernet RJ45 port repair, SD card reader troubleshooting, and M.2 Wi-Fi, Bluetooth, and antenna repair.',
    metaTitle: 'Laptop Ports, Wi-Fi & Bluetooth Repair Macherla | ServiceDunia',
    metaDescription: 'USB-C, HDMI, audio jack, Ethernet, SD slot, Wi-Fi card, and antenna repair for laptops in Macherla.',
    keywords: ['laptop usb c repair macherla', 'laptop wifi repair palnadu'],
  }),
  svc({
    title: 'Laptop Speaker, Webcam & Microphone Repair',
    slug: 'laptop-audio-webcam-microphone-repair-macherla',
    symptomKeys: ['audio_webcam_fault'],
    shortDescription: 'Speaker replacement, low or crackled audio checks, internal mic, webcam replacement, and drivers.',
    description:
      'Built-in audio and camera servicing: speaker replacement, low or distorted audio diagnosis, microphone repair, ' +
      'webcam module replacement, and Windows camera/audio driver or privacy-switch troubleshooting.',
    metaTitle: 'Laptop Speaker, Mic & Webcam Repair Macherla | ServiceDunia',
    metaDescription: 'Fix crackling laptop speakers, dead webcams, microphone faults, and audio drivers in Macherla, Palnadu.',
    keywords: ['laptop speaker replacement macherla', 'laptop webcam repair palnadu'],
  }),
  svc({
    title: 'Laptop Windows & Software Troubleshooting',
    slug: 'laptop-windows-os-software-repair-macherla',
    symptomKeys: ['boot_failure', 'slow_performance', 'windows_software_issue'],
    isPopular: true,
    shortDescription: 'Windows reinstall, startup and BSOD fixes, official drivers, update errors, malware cleanup, and backups.',
    description:
      'Clean software servicing in Macherla: Windows installation/reinstall, startup repair, blue-screen BSOD checks, ' +
      'driver installation, Windows Update fixes, system restore, malware removal, performance tuning, and backup setup.',
    metaTitle: 'Laptop Windows & Software Repair Macherla | ServiceDunia',
    metaDescription: 'Windows reinstall, BSOD fixes, driver setup, update repair, malware cleanup, and backup in Macherla.',
    keywords: ['windows installation macherla', 'laptop software repair palnadu'],
  }),
  svc({
    title: 'Laptop Liquid Spill & Accidental Damage Repair',
    slug: 'laptop-liquid-accidental-damage-repair-macherla',
    symptomKeys: ['liquid_damage', 'no_power', 'hinge_body_port'],
    shortDescription: 'Emergency liquid spill inspection, ultrasonic cleaning, corrosion checks, component swap, and drop check.',
    description:
      'Immediate power-disconnected liquid spill inspection: battery isolation, internal spill cleaning, board corrosion check, ' +
      'damaged component replacement, and accidental drop impact assessment before corrosion spreads.',
    metaTitle: 'Laptop Liquid Spill & Drop Damage Repair Macherla | ServiceDunia',
    metaDescription: 'Fast liquid spill cleanup, corrosion removal, and drop damage inspection for laptops in Macherla, Palnadu.',
    keywords: ['laptop liquid spill repair macherla', 'water damage laptop palnadu'],
  }),
  svc({
    title: 'Laptop Data Transfer, Backup & Recovery Check',
    slug: 'laptop-data-transfer-backup-recovery-macherla',
    symptomKeys: ['data_loss', 'storage_not_detected', 'boot_failure'],
    shortDescription: 'File transfer, pre-repair backup, new-laptop migration, and unreadable drive assessment linked to Data Recovery.',
    description:
      'Safe handling for files, photos, and Tally data: file transfer, pre-repair backup, migration to a new laptop, ' +
      'and recovery checks for deleted files or non-booting drives via ServiceDunia Data Recovery (/services/data-recovery).',
    metaTitle: 'Laptop Data Transfer, Backup & Recovery Macherla | ServiceDunia',
    metaDescription: 'Pre-repair laptop file transfer, replacement migration, and non-boot recovery checks in Macherla.',
    keywords: ['laptop data transfer macherla', 'laptop file backup recovery palnadu'],
    faqItems: [{ question: 'What if my drive clicks or disappears?', answer: 'Shut the laptop off immediately. We route drive-level cases to Data Recovery without risky retries.' }],
  }),
];

module.exports = { LAPTOP_SERVICES_SEED };
