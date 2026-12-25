const { CONTENT_STATUS, DEVICE_TYPES } = require('../../constants');
const { LOCATION } = require('./serviceduniaCategoriesData');
const { CATEGORY_FAQS } = require('./serviceduniaCategoryFaqsData');
const { ALL_LAPTOP_BRANDS } = require('./serviceduniaLaptopServicesData');

const DESKTOP_BRANDS = ['dell', 'alienware', 'hp', 'compaq', 'lenovo', 'asus', 'acer', 'msi', 'gigabyte', 'asrock', 'intel', 'amd', 'apple'];
const MONITOR_BRANDS = [...DESKTOP_BRANDS, 'lg', 'samsung'];
const DESKTOP_FAMILIES = ['OptiPlex', 'Inspiron Desktop', 'Alienware Aurora', 'ProDesk', 'All-in-One', 'ThinkCentre', 'iMac', 'Mac mini'];
const STORAGE_BRANDS = ['western-digital-wd', 'seagate', 'sandisk', 'kingston', 'crucial', 'samsung', 'intel'];
const DEVICE_STORAGE_BRANDS = [...new Set([...STORAGE_BRANDS, ...ALL_LAPTOP_BRANDS, 'apple', 'asrock', 'amd'])];

const dsk = ({ metaTitle, metaDescription, keywords, ...cfg }) => ({
  categorySlug: 'desktop-repair',
  deviceTypes: [DEVICE_TYPES.DESKTOP],
  brandSlugs: DESKTOP_BRANDS,
  supportedModelFamilies: DESKTOP_FAMILIES,
  price: 'Free Diagnosis',
  isPopular: false,
  status: CONTENT_STATUS.DRAFT,
  location: LOCATION,
  seo: { metaTitle, metaDescription, keywords },
  ...cfg,
  faqItems: CATEGORY_FAQS[cfg.slug] || cfg.faqItems || [],
});

const dr = ({ metaTitle, metaDescription, keywords, ...cfg }) => ({
  categorySlug: 'data-recovery',
  deviceTypes: [DEVICE_TYPES.STORAGE, DEVICE_TYPES.LAPTOP, DEVICE_TYPES.DESKTOP, DEVICE_TYPES.MACBOOK],
  brandSlugs: STORAGE_BRANDS,
  price: 'Free Diagnosis',
  isPopular: false,
  isSpecialist: true,
  status: CONTENT_STATUS.DRAFT,
  location: LOCATION,
  seo: { metaTitle, metaDescription, keywords },
  ...cfg,
  faqItems: CATEGORY_FAQS[cfg.slug] || cfg.faqItems || [],
});

const DESKTOP_SERVICES_SEED = [
  dsk({
    title: 'Desktop Motherboard, BIOS & Graphics Card Repair',
    slug: 'desktop-motherboard-bios-gpu-repair-macherla',
    symptomKeys: ['no_power', 'no_display', 'frequent_restart', 'bios_firmware_error', 'gaming_gpu_issue'],
    isSpecialist: true,
    shortDescription: 'Motherboard troubleshooting, CMOS/BIOS recovery, RAM slot checks, and GPU no-signal diagnosis.',
    description:
      'Bench testing for desktop motherboards and graphics cards in Macherla: power-rail and VRM fault checks, ' +
      'BIOS/CMOS recovery, PCIe slot and dedicated GPU signal testing, and compatible board replacement quotes.',
    metaTitle: 'Desktop Motherboard & GPU Repair Macherla | ServiceDunia',
    metaDescription: 'Desktop motherboard diagnostics, BIOS recovery, and graphics card signal repair in Macherla, Palnadu.',
    keywords: ['desktop motherboard repair macherla', 'pc bios gpu repair palnadu'],
  }),
  dsk({
    title: 'Desktop RAM, NVMe & SATA SSD Upgrade',
    slug: 'desktop-ram-nvme-sata-ssd-upgrade-macherla',
    symptomKeys: ['slow_performance', 'storage_not_detected'],
    isPopular: true,
    shortDescription: 'Boost old office and home PCs with DDR4/DDR5 RAM, SATA or NVMe SSDs, and clean OS cloning.',
    description:
      'Evaluate motherboard memory limits and M.2/SATA bays to upgrade slow billing or home desktops cleanly. ' +
      'Includes disk cloning or fresh OS migration so photos, Tally data, and billing apps stay intact.',
    metaTitle: 'Desktop RAM & SSD Upgrade in Macherla | ServiceDunia',
    metaDescription: 'Speed up slow desktop PCs with compatible DDR RAM and NVMe or SATA SSD upgrades in Macherla.',
    keywords: ['desktop ssd upgrade macherla', 'computer ram upgrade palnadu'],
  }),
  dsk({
    title: 'Desktop Cooling, Fan & Dust Maintenance',
    slug: 'desktop-cooling-fan-thermal-dust-service-macherla',
    symptomKeys: ['overheating', 'frequent_restart', 'slow_performance'],
    shortDescription: 'Cabinet dust cleanup, CPU cooler fan replacement, and thermal paste renewal for steady operation.',
    description:
      'Overheating desktop CPUs throttle and shut down unexpectedly in warm weather. We clear packed cabinet and heatsink dust, ' +
      'replace noisy case or CPU fans, and renew thermal compound for quiet, stable operation.',
    metaTitle: 'Desktop PC Cooling & Fan Cleaning Macherla | ServiceDunia',
    metaDescription: 'Desktop dust cleaning, CPU fan replacement, and thermal paste service in Macherla, Palnadu.',
    keywords: ['desktop cooling service macherla', 'pc overheating fan repair palnadu'],
  }),
  dsk({
    title: 'Desktop Windows OS, Driver & Software Repair',
    slug: 'desktop-windows-os-driver-software-repair-macherla',
    symptomKeys: ['boot_failure', 'slow_performance', 'windows_software_issue'],
    isPopular: true,
    shortDescription: 'Windows 10/11 reinstall, BSOD startup repair, official drivers, malware cleanup, and backups.',
    description:
      'Clean Windows installation and software troubleshooting for billing counters, schools, and home PCs in Macherla: ' +
      'boot-loop fixes, BSOD checks, chipset and printer driver setup, malware removal, and data backup.',
    metaTitle: 'Desktop Windows & Software Repair Macherla | ServiceDunia',
    metaDescription: 'Windows reinstall, BSOD startup fixes, driver setup, and malware cleanup for desktops in Macherla.',
    keywords: ['desktop windows install macherla', 'computer software repair palnadu'],
  }),
  dsk({
    title: 'Desktop Ports, Display Output & Monitor Check',
    slug: 'desktop-monitor-ports-peripherals-repair-macherla',
    deviceTypes: [DEVICE_TYPES.DESKTOP, DEVICE_TYPES.MONITOR],
    brandSlugs: MONITOR_BRANDS,
    symptomKeys: ['no_display', 'hinge_body_port', 'wireless_fault'],
    shortDescription: 'HDMI/VGA/DP no-signal fixes, front USB/audio panel repair, LAN port checks, and monitor testing.',
    description:
      'Isolate whether no-signal errors come from the monitor, cable, or tower: HDMI/DisplayPort/VGA testing, ' +
      'front USB and audio header repair, PCIe Wi-Fi/LAN troubleshooting, and monitor power check.',
    metaTitle: 'Desktop Ports & Monitor Signal Check Macherla | ServiceDunia',
    metaDescription: 'Fix desktop HDMI/VGA no-signal errors, USB ports, LAN, and monitor faults in Macherla, Palnadu.',
    keywords: ['desktop monitor no signal macherla', 'pc usb port lan repair palnadu'],
  }),
];

const DATA_RECOVERY_SERVICES_SEED = [
  dr({
    title: 'External Hard Drive & Portable SSD Recovery',
    slug: 'external-hard-drive-portable-ssd-recovery-macherla',
    symptomKeys: ['data_loss', 'storage_not_detected'],
    isPopular: true,
    shortDescription: 'Recovery checks for unrecognized, slow, or corrupted USB external HDDs and portable SSDs.',
    description:
      'When an external WD, Seagate, SanDisk, or Samsung drive fails to mount, freezes File Explorer, or shows bad sectors, ' +
      'we test interface health and perform sector-level imaging to recover accessible photos and work folders safely.',
    metaTitle: 'External HDD & Portable SSD Recovery Macherla | ServiceDunia',
    metaDescription: 'Confidential file recovery checks for external USB hard drives and portable SSDs in Macherla, Palnadu.',
    keywords: ['external hard drive recovery macherla', 'portable ssd data recovery palnadu'],
  }),
  dr({
    title: 'USB Pen Drive & SD Memory Card Recovery',
    slug: 'usb-pendrive-sd-memory-card-recovery-macherla',
    symptomKeys: ['data_loss', 'storage_not_detected'],
    shortDescription: 'Recover photos, documents, and camera files from corrupted USB flash drives and SD/microSD cards.',
    description:
      'Logical recovery inspection for camera SD cards, phone microSD cards, and USB pen drives showing 0-byte folders, ' +
      'RAW filesystem prompts, or accidental deletion, handled privately without overwriting original sectors.',
    metaTitle: 'USB Pen Drive & SD Card Data Recovery Macherla | ServiceDunia',
    metaDescription: 'Safe logical data recovery for corrupted USB pen drives and SD memory cards in Macherla, Palnadu.',
    keywords: ['pendrive data recovery macherla', 'sd card photo recovery palnadu'],
  }),
  dr({
    title: 'Deleted Files, RAW & Formatted Partition Recovery',
    slug: 'deleted-files-formatted-partition-recovery-macherla',
    brandSlugs: DEVICE_STORAGE_BRANDS,
    symptomKeys: ['data_loss'],
    shortDescription: 'Safe logical scan and recovery for accidentally formatted drives and RAW Windows partitions.',
    description:
      'Accidental quick-format, lost partition tables, or RAW drive prompts often leave underlying file headers intact if no new data is written. ' +
      'ServiceDunia runs read-only sector scans and confirms recoverable files transparently; TRIM-cleared SSD blocks are assessed honestly first.',
    metaTitle: 'Deleted & Formatted Drive Data Recovery Macherla | ServiceDunia',
    metaDescription: 'Read-only logical recovery for accidentally formatted drives and RAW partitions in Macherla, Palnadu.',
    keywords: ['formatted drive recovery macherla', 'raw partition data recovery palnadu'],
  }),
  dr({
    title: 'Unbootable Laptop & Damaged Computer Data Extraction',
    slug: 'dead-laptop-desktop-storage-extraction-macherla',
    brandSlugs: DEVICE_STORAGE_BRANDS,
    symptomKeys: ['data_loss', 'boot_failure', 'no_power'],
    isPopular: true,
    shortDescription: 'Extract Tally data, photos, and documents safely from dead, liquid-damaged, or non-booting PCs.',
    description:
      'Even if a laptop motherboard fails or Windows enters an infinite boot loop, your NVMe SSD or SATA drive may still be readable. ' +
      'We remove and image healthy storage safely (checking BitLocker, FileVault, or T2/Apple Silicon soldered-SSD limits upfront) to back up critical Tally, school, and family files.',
    metaTitle: 'Dead Laptop & PC Data Extraction Macherla | ServiceDunia',
    metaDescription: 'Safe data extraction from dead or unbootable laptops, MacBooks, and desktops in Macherla, Palnadu.',
    keywords: ['dead laptop data recovery macherla', 'unbootable pc file extraction palnadu'],
  }),
];

module.exports = { DESKTOP_SERVICES_SEED, DATA_RECOVERY_SERVICES_SEED, DEVICE_STORAGE_BRANDS };
