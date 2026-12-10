const { CONTENT_STATUS, DEVICE_TYPES } = require('../../constants');
const { LOCATION } = require('./serviceduniaCategoriesData');

const CORE_LAPTOP_BRANDS = ['dell', 'hp', 'lenovo', 'asus', 'acer', 'msi', 'samsung', 'microsoft', 'lg'];
const EXTENDED_LAPTOP_BRANDS = [
  ...CORE_LAPTOP_BRANDS,
  'toshiba-dynabook',
  'fujitsu',
  'sony-vaio',
  'xiaomi-redmi',
  'honor',
  'realme',
];

const UPGRADABLE_RAM_SSD_FAMILIES = [
  'Inspiron', 'Latitude', 'Vostro', 'Precision', 'Alienware',
  'Pavilion', 'EliteBook', 'ProBook', 'Victus', 'Omen',
  'IdeaPad', 'ThinkPad', 'ThinkBook', 'Legion', 'LOQ',
  'VivoBook', 'ROG', 'TUF Gaming', 'Aspire', 'Nitro', 'Predator', 'TravelMate',
  'GF / Cyborg', 'Katana', 'Lifebook',
];

const GAMING_WORKSTATION_FAMILIES = ['Precision', 'Alienware', 'Victus', 'Omen', 'Legion', 'LOQ', 'ROG', 'TUF Gaming', 'Nitro', 'Predator', 'GF / Cyborg', 'Katana', 'ThinkPad'];

const svc = (cfg) => ({
  categorySlug: 'laptop-repair',
  deviceTypes: [DEVICE_TYPES.LAPTOP],
  brandSlugs: EXTENDED_LAPTOP_BRANDS,
  price: 'Free Diagnosis',
  isPopular: false,
  status: CONTENT_STATUS.DRAFT,
  location: LOCATION,
  ...cfg,
});

const LAPTOP_SERVICES_SEED = [
  svc({
    title: 'Laptop Diagnosis & Health Check in Macherla',
    slug: 'laptop-diagnosis-health-check-macherla',
    supportedModelFamilies: [...GAMING_WORKSTATION_FAMILIES, 'Inspiron', 'Latitude', 'Pavilion', 'ThinkPad', 'VivoBook', 'Aspire'],
    symptomKeys: ['no_power', 'no_display', 'slow_performance', 'frequent_restart'],
    isPopular: true,
    shortDescription: 'Free full health check for no-power, black-screen, slow performance, and random shutdown issues.',
    description:
      'Complete bench diagnosis in Macherla before any repair begins: no-power verification, black-screen isolation, slow laptop bottleneck checks, random shutdown and restart troubleshooting, and gaming or workstation crash testing under load. Estimates follow confirmed findings with no charge for fruitless checks.',
    seo: {
      metaTitle: 'Laptop Diagnosis & Health Check in Macherla | ServiceDunia',
      metaDescription: 'Free laptop health check for dead, black-screen, slow, and auto-restarting laptops in Macherla, Palnadu.',
      keywords: ['laptop diagnosis macherla', 'no power laptop check palnadu'],
    },
    faqItems: [{ question: 'Do I pay if no fault is repairable or I skip repair?', answer: 'No. Standard physical inspection and fault diagnosis carry no repair fee if you decline an itemized estimate.' }],
  }),
  svc({
    title: 'Laptop Battery, Charger & DC Jack Repair',
    slug: 'laptop-battery-charger-dc-jack-repair',
    supportedModelFamilies: ['Inspiron', 'Latitude', 'Vostro', 'Pavilion', 'ProBook', 'IdeaPad', 'ThinkPad', 'VivoBook', 'Aspire', 'Modern'],
    symptomKeys: ['not_charging', 'battery_drain', 'no_power'],
    isPopular: true,
    shortDescription: 'Battery and swollen battery replacement, charger checks, DC/USB-C charging repair, and power buttons.',
    description:
      'Complete power inspection covering battery health checks, swollen battery replacement, charger adapter testing and replacement, DC jack charging port replacement, supported USB-C PD charging port repair, power button switch repair, and onboard charging circuit checks. USB-C PD wattage and internal cable limits are checked against model specs.',
    seo: {
      metaTitle: 'Laptop Battery & Charging Repair in Macherla | ServiceDunia',
      metaDescription: 'Swollen laptop battery replacement, charger checks, USB-C and DC jack port repair in Macherla, Palnadu.',
      keywords: ['laptop battery replacement macherla', 'laptop charging port repair palnadu'],
    },
    faqItems: [{ question: 'Can every USB-C port charge a laptop?', answer: 'No. Some laptops only use USB-C for data or display; we check whether USB-C Power Delivery is supported before repair.' }],
  }),
  svc({
    title: 'Laptop Screen & Display Replacement in Macherla',
    slug: 'laptop-screen-display-replacement-macherla',
    supportedModelFamilies: ['Inspiron', 'Latitude', 'Vostro', 'XPS', 'Precision', 'Alienware', 'Pavilion', 'Victus', 'Omen', 'ThinkPad', 'IdeaPad', 'Legion', 'LOQ', 'VivoBook', 'ROG', 'TUF Gaming', 'Aspire', 'Nitro', 'Predator'],
    symptomKeys: ['display_damage', 'no_display'],
    isPopular: true,
    shortDescription: 'LCD, LED-backlit and OLED panel replacement, touchscreen assemblies, eDP cables, and high-refresh screens.',
    description:
      'Screen replacement matched by model, resolution, 30/40-pin eDP connector, and refresh rate: standard HD/FHD LED-backlit LCD and OLED panels, touchscreen repair or full digitizer assembly replacement, display cable replacement, backlight troubleshooting, flickering and vertical display lines diagnosis, external monitor troubleshooting, and gaming/workstation high-refresh-rate panels (120Hz/144Hz/240Hz), including Dell Inspiron, Latitude, Vostro, and XPS options.',
    seo: {
      metaTitle: 'Laptop Screen Replacement in Macherla | ServiceDunia',
      metaDescription: 'Laptop LCD, OLED, touchscreen, display cable, and 144Hz panel replacement across Macherla, Palnadu.',
      keywords: ['laptop screen replacement macherla', 'dell laptop screen replacement macherla'],
    },
    faqItems: [{ question: 'Can torn-down touchscreens swap only glass?', answer: 'Many glued touchscreen assemblies (such as XPS or Surface panels) require matched LCD-plus-digitizer modules verified before ordering.' }],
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
      'Structured motherboard troubleshooting in Macherla: power-rail and short-circuit diagnosis, practical component-level repair or full motherboard replacement when required, BIOS or UEFI firmware recovery and updates, and integrated or discrete graphics diagnosis where parts and schematics permit. Specialist micro-soldering scope is confirmed prior to approval.',
    seo: {
      metaTitle: 'Laptop Motherboard Repair in Macherla | ServiceDunia',
      metaDescription: 'Laptop motherboard diagnosis, BIOS/UEFI recovery, graphics checks, and board replacement in Macherla, Palnadu.',
      keywords: ['laptop motherboard repair macherla', 'bios recovery laptop palnadu'],
    },
    faqItems: [{ question: 'Are damaged GPUs always repairable?', answer: 'Severe die failure may require full board replacement rather than component repair; we inform you after board testing.' }],
  }),
  svc({
    title: 'Laptop Keyboard & Touchpad Replacement',
    slug: 'laptop-keyboard-trackpad-hinge-repair',
    symptomKeys: ['keyboard_fault'],
    isPopular: true,
    shortDescription: 'Keyboard replacement, stuck or damaged key repair, backlight fixes, touchpad and ribbon cable repair.',
    description:
      'Key-by-key input service covering full keyboard replacement, damaged or stuck key mechanism repair where practical, keyboard backlight repair, glass/precision touchpad replacement, and touchpad button or flex cable repair. Riveted palm-rest keyboards are checked for top-case vs insert compatibility.',
    seo: {
      metaTitle: 'Laptop Keyboard & Touchpad Repair in Macherla | ServiceDunia',
      metaDescription: 'Laptop keyboard, backlit key, and touchpad replacement with ribbon cable checks in Macherla, Palnadu.',
      keywords: ['laptop keyboard replacement macherla', 'laptop touchpad repair palnadu'],
    },
  }),
  svc({
    title: 'Laptop Hinge, Lid & Body Casing Repair',
    slug: 'laptop-hinge-body-casing-repair-macherla',
    symptomKeys: ['hinge_body_port'],
    shortDescription: 'Hinge repair and replacement, broken hinge mounts, display lids, bezels, palm-rests, and bottom covers.',
    description:
      'Structural casing restoration for cracked or stiff laptops: hinge tension tuning, hinge repair and replacement, broken brass-nut hinge mount repair, and model-matched display lid, front LCD bezel, palm-rest, and bottom base cover replacement so closing force never stresses the LCD.',
    seo: {
      metaTitle: 'Laptop Hinge & Body Casing Repair Macherla | ServiceDunia',
      metaDescription: 'Broken laptop hinge mount repair, lid, bezel, palm-rest, and bottom cover replacement in Macherla, Palnadu.',
      keywords: ['laptop hinge repair macherla', 'broken laptop body repair palnadu'],
    },
  }),
  svc({
    title: 'Laptop Overheating, Fan & Cooling Service',
    slug: 'laptop-overheating-fan-liquid-spill-service',
    supportedModelFamilies: [...GAMING_WORKSTATION_FAMILIES, 'Inspiron', 'Pavilion', 'ThinkPad', 'VivoBook', 'Aspire'],
    symptomKeys: ['overheating', 'slow_performance', 'frequent_restart'],
    isPopular: true,
    shortDescription: 'Overheating diagnosis, internal dust cleaning, fan replacement, heatsink and thermal paste service.',
    description:
      'Prevent thermal throttling across standard, gaming, and workstation laptops: overheating diagnosis under load, full internal dust cleaning, noisy or seized cooling fan cleaning and replacement, copper heatsink inspection, and quality thermal paste and VRM thermal pad replacement.',
    seo: {
      metaTitle: 'Laptop Cooling, Fan & Overheating Repair Macherla | ServiceDunia',
      metaDescription: 'Laptop fan replacement, dust cleanup, thermal paste renewal, and gaming throttling service in Macherla.',
      keywords: ['laptop overheating clean macherla', 'gaming laptop cooling service palnadu'],
    },
  }),
  svc({
    title: 'Laptop RAM & SSD Storage Upgrade in Macherla',
    slug: 'laptop-ram-ssd-storage-upgrade-macherla',
    supportedModelFamilies: UPGRADABLE_RAM_SSD_FAMILIES,
    symptomKeys: ['slow_performance', 'storage_not_detected'],
    isPopular: true,
    shortDescription: 'RAM, HDD, SATA/M.2 SATA and NVMe SSD upgrades, compatibility checks, disk cloning, and OS migration.',
    description:
      'Speed upgrades matched strictly to motherboard slot limits: SO-DIMM DDR4/DDR5 RAM upgrade and replacement, HDD replacement, 2.5-inch SATA and M.2 SATA SSD upgrades, high-speed PCIe NVMe SSD upgrades for standard and gaming laptops, slot/generation compatibility checks, and full disk cloning or migration to the new drive. Soldered-RAM ultrabooks (XPS, Yoga, Swift, Surface Laptop/Pro, Gram, Galaxy Book) are verified before ordering.',
    seo: {
      metaTitle: 'Laptop RAM & SSD Upgrade in Macherla | ServiceDunia',
      metaDescription: 'Compatible laptop RAM, NVMe/SATA SSD upgrades, disk cloning, and migration in Macherla, Palnadu.',
      keywords: ['laptop ssd upgrade macherla', 'laptop ram upgrade palnadu'],
    },
    faqItems: [{ question: 'Can all thin laptops upgrade RAM?', answer: 'No. Many slim models solder LPDDR memory onto the motherboard with no empty slot; we check slot count and max capacity first.' }],
  }),
  svc({
    title: 'Laptop Ports, Wi-Fi & Bluetooth Repair',
    slug: 'laptop-ports-wifi-connectivity-repair-macherla',
    symptomKeys: ['hinge_body_port', 'wireless_fault'],
    shortDescription: 'USB-A/USB-C, HDMI, DisplayPort, headphone jack, LAN, SD reader, Wi-Fi card, and antenna repair.',
    description:
      'Restore physical ports and wireless links: loose USB-A and USB-C port repair, HDMI and DisplayPort output troubleshooting, 3.5mm headphone jack replacement, Gigabit Ethernet RJ45 repair, SD card reader checks, M.2 Wi-Fi and Bluetooth adapter replacement, and routed lid antenna cable repair.',
    seo: {
      metaTitle: 'Laptop Ports, Wi-Fi & Bluetooth Repair Macherla | ServiceDunia',
      metaDescription: 'USB-C, HDMI, audio jack, Ethernet, SD slot, Wi-Fi card, and antenna repair for laptops in Macherla.',
      keywords: ['laptop usb c repair macherla', 'laptop wifi repair palnadu'],
    },
  }),
  svc({
    title: 'Laptop Speaker, Webcam & Microphone Repair',
    slug: 'laptop-audio-webcam-microphone-repair-macherla',
    symptomKeys: ['audio_webcam_fault'],
    shortDescription: 'Speaker replacement, low or crackled audio checks, internal mic, webcam replacement, and drivers.',
    description:
      'Built-in conferencing hardware and driver checks: blown speaker replacement, low or distorted audio diagnosis, array microphone repair, webcam camera module and lid-harness replacement, and Windows audio/camera privacy or driver troubleshooting.',
    seo: {
      metaTitle: 'Laptop Speaker, Mic & Webcam Repair Macherla | ServiceDunia',
      metaDescription: 'Fix crackling laptop speakers, dead webcams, microphone faults, and audio drivers in Macherla, Palnadu.',
      keywords: ['laptop speaker replacement macherla', 'laptop webcam repair palnadu'],
    },
  }),
  svc({
    title: 'Laptop Windows & Software Troubleshooting',
    slug: 'laptop-windows-os-software-repair-macherla',
    symptomKeys: ['boot_failure', 'slow_performance', 'windows_software_issue'],
    isPopular: true,
    shortDescription: 'Windows reinstall, startup and BSOD fixes, official drivers, update errors, malware cleanup, and backups.',
    description:
      'Clean software servicing in Macherla: clean Windows installation and reinstall with backed-up user data, startup boot repair, blue-screen BSOD stop-code troubleshooting, official OEM driver installation, stuck Windows Update fixes, system restore recovery, malware removal, background bloat troubleshooting, and scheduled local backup setup.',
    seo: {
      metaTitle: 'Laptop Windows & Software Repair Macherla | ServiceDunia',
      metaDescription: 'Windows reinstall, BSOD fixes, driver setup, update repair, malware cleanup, and backup in Macherla.',
      keywords: ['windows installation macherla', 'laptop software repair palnadu'],
    },
  }),
  svc({
    title: 'Laptop Liquid Spill & Accidental Damage Repair',
    slug: 'laptop-liquid-accidental-damage-repair-macherla',
    symptomKeys: ['liquid_damage', 'no_power', 'hinge_body_port'],
    shortDescription: 'Emergency liquid spill inspection, ultrasonic cleaning, corrosion checks, component swap, and drop check.',
    description:
      'Immediate power-disconnected liquid spill inspection for water, tea, or coffee accidents: battery isolation, internal spill cleaning, board corrosion assessment, damaged keyboard/trackpad/DC component replacement, and structural drop damage assessment before shorts spread.',
    seo: {
      metaTitle: 'Laptop Liquid Spill & Drop Damage Repair Macherla | ServiceDunia',
      metaDescription: 'Fast liquid spill cleanup, corrosion removal, and drop damage inspection for laptops in Macherla, Palnadu.',
      keywords: ['laptop liquid spill repair macherla', 'water damage laptop palnadu'],
    },
  }),
  svc({
    title: 'Laptop Data Transfer, Backup & Recovery Check',
    slug: 'laptop-data-transfer-backup-recovery-macherla',
    symptomKeys: ['data_loss', 'storage_not_detected', 'boot_failure'],
    shortDescription: 'File transfer, pre-repair backup, new-laptop migration, and unreadable drive assessment linked to Data Recovery.',
    description:
      'Safe handling of personal documents, photos, and Tally data: verified pre-repair backups, complete file migration to a replacement laptop, and non-destructive recovery assessment for deleted files, unreadable SSD/HDD partitions, or unbootable laptops. Complex logical or drive-level recovery cases route directly to ServiceDunia Data Recovery (/services/data-recovery).',
    seo: {
      metaTitle: 'Laptop Data Transfer, Backup & Recovery Macherla | ServiceDunia',
      metaDescription: 'Pre-repair laptop file transfer, replacement migration, and non-boot recovery checks in Macherla.',
      keywords: ['laptop data transfer macherla', 'laptop file backup recovery palnadu'],
    },
    faqItems: [{ question: 'What if my laptop hard drive is clicking or unrecognized?', answer: 'Turn the laptop off immediately. We inspect it under our Data Recovery workflow without risky write retries.' }],
  }),
];

module.exports = { LAPTOP_SERVICES_SEED };
