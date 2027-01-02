import { getCategoryBySlug, getPublicBrands, getServices } from './api';
import type { LaptopRepairGroup } from './laptopCatalogue';

export const CATEGORY_BRAND_TYPES: Record<string, string> = {
  'laptop-repair': 'LAPTOP',
  'macbook-repair': 'MACBOOK',
  'desktop-repair': 'DESKTOP',
  'data-recovery': 'STORAGE',
  'cctv-service': 'CCTV',
};

export async function loadCategoryCatalogueData(category: string) {
  const cat = (await getCategoryBySlug(category)).data;
  const isPublished = cat && (cat.status ? cat.status === 'PUBLISHED' : cat.isActive === true && cat.isArchived !== true);
  if (!cat || !isPublished) return null;

  const brandDeviceType = CATEGORY_BRAND_TYPES[category];
  let servicesUnavailable = false;
  const [svcRes, brandRes] = await Promise.all([
    getServices(`category=${cat._id}`).catch(() => {
      servicesUnavailable = true;
      return { data: [] };
    }),
    brandDeviceType ? getPublicBrands(brandDeviceType).catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
  ]);
  const publishedBrands = (brandRes.data || []).filter((b) => b.publicStatus === 'PUBLISHED');
  return { cat, services: svcRes.data || [], publishedBrands, servicesUnavailable };
}

export interface DivisionCatalogueConfig {
  heading: string;
  subtitle: string;
  anchorId: string;
  anchorLabel: string;
  fullTitle: string;
  fullSubtitle: string;
  modelSeriesNote?: string;
  quoteCategorySlug?: string;
  groups: LaptopRepairGroup[];
}

export const DIVISION_CATALOGUES: Record<string, DivisionCatalogueConfig> = {
  'macbook-repair': {
    heading: 'Common MacBook Repairs',
    subtitle: 'Most requested Intel & Apple Silicon MacBook repairs in Macherla with free inspection first.',
    anchorId: 'full-macbook-catalogue',
    anchorLabel: 'View all MacBook repairs →',
    fullTitle: 'Full MacBook Repair Catalogue',
    fullSubtitle: 'Complete MacBook Air & MacBook Pro repair groups with transparent written approval estimates.',
    modelSeriesNote: 'Supported series: MacBook Air (Intel, M1, M2, M3) and MacBook Pro (13", 14", 15", 16").',
    groups: [
      { id: 'mb-power', title: 'No-Power, Logic Board & Charging', slugs: ['macbook-air-pro-repair-macherla', 'macbook-battery-magsafe-usbc-charging-repair'] },
      { id: 'mb-display', title: 'Retina Display, Hinges & Casing', slugs: ['macbook-retina-display-screen-replacement-macherla', 'macbook-hinge-body-top-case-repair-macherla'] },
      { id: 'mb-input', title: 'Keyboard, Trackpad & Ports', slugs: ['macbook-keyboard-trackpad-hinge-repair-macherla', 'macbook-ports-usbc-thunderbolt-wifi-repair-macherla'] },
      {
        id: 'mb-care',
        title: 'Cooling, Audio, Spill & macOS',
        slugs: [
          'macbook-overheating-fan-thermal-service-macherla',
          'macbook-speaker-webcam-microphone-repair-macherla',
          'macbook-liquid-spill-corrosion-repair-macherla',
          'macbook-macos-recovery-ssd-data-backup-macherla',
        ],
      },
    ],
  },
  'desktop-repair': {
    heading: 'Common Desktop PC Repairs',
    subtitle: 'Home, billing counter, and office desktop PC diagnostics and upgrades in Macherla.',
    anchorId: 'full-desktop-catalogue',
    anchorLabel: 'View all desktop repairs →',
    fullTitle: 'Full Desktop Repair Catalogue',
    fullSubtitle: 'Branded (Dell OptiPlex, HP ProDesk, Lenovo ThinkCentre, iMac, Mac mini) and custom Intel/AMD towers.',
    modelSeriesNote: 'Covers ATX SMPS power supplies, motherboards, DDR4/DDR5 RAM, NVMe/SATA SSDs, monitors, and Windows OS.',
    groups: [
      { id: 'dsk-power', title: 'No-Power, SMPS & Motherboard', slugs: ['desktop-pc-repair-smps-upgrade-macherla', 'desktop-motherboard-bios-gpu-repair-macherla'] },
      { id: 'dsk-speed', title: 'RAM, SSD Upgrades & Thermal Care', slugs: ['desktop-ram-nvme-sata-ssd-upgrade-macherla', 'desktop-cooling-fan-thermal-dust-service-macherla'] },
      { id: 'dsk-os', title: 'Windows OS, Ports & Monitors', slugs: ['desktop-windows-os-driver-software-repair-macherla', 'desktop-monitor-ports-peripherals-repair-macherla'] },
    ],
  },
  'data-recovery': {
    heading: 'Common Data Recovery Cases',
    subtitle: 'Read-only logical recovery checks and dead-device storage extraction with strict privacy.',
    anchorId: 'full-recovery-catalogue',
    anchorLabel: 'View all recovery services →',
    fullTitle: 'Full Data Recovery Catalogue',
    fullSubtitle: 'Free initial readability inspection before quoting; SSD TRIM and severe mechanical limits are explained upfront.',
    modelSeriesNote: 'Supports internal laptop/MacBook/desktop HDDs & SSDs, external USB drives, pen drives, and SD/microSD cards.',
    groups: [
      { id: 'dr-devices', title: 'Dead Laptop, Desktop & Internal Drives', slugs: ['dead-laptop-desktop-storage-extraction-macherla', 'hard-drive-ssd-data-recovery-macherla'] },
      { id: 'dr-media', title: 'External Drives, Pen Drives & Partitions', slugs: ['external-hard-drive-portable-ssd-recovery-macherla', 'usb-pendrive-sd-memory-card-recovery-macherla', 'deleted-files-formatted-partition-recovery-macherla'] },
    ],
  },
  'cctv-service': {
    heading: 'Popular CCTV & Surveillance Services',
    subtitle: 'Sales enquiries, Analog HD & IP installation, DVR/NVR repair, AMC maintenance, and mobile viewing in Macherla.',
    anchorId: 'full-cctv-catalogue',
    anchorLabel: 'View all CCTV services →',
    fullTitle: 'Full CCTV & Surveillance Service Directory',
    fullSubtitle: 'End-to-end camera installation, repairs, accessories, upgrades, and warranty guidance in Macherla, Palnadu.',
    modelSeriesNote: 'Covers Analog HD (BNC), IP/PoE network, Wi-Fi, and 4G/SIM cameras, plus DVR, NVR, XVR, SMPS, PoE switches, and 24x7 surveillance HDDs.',
    quoteCategorySlug: 'cctv-cameras',
    groups: [
      { id: 'cctv-setup', title: 'Installation & Camera Sales Enquiries', slugs: ['cctv-installation-dvr-repair-macherla', 'cctv-camera-sales-consultation-macherla'] },
      { id: 'cctv-repair', title: 'Repairs, Remote View & Upgrades', slugs: ['cctv-camera-dvr-nvr-repair-macherla', 'cctv-remote-viewing-network-setup-macherla', 'cctv-system-upgrade-camera-expansion-macherla'] },
      { id: 'cctv-care', title: 'Maintenance AMC, Accessories & Warranty', slugs: ['cctv-maintenance-amc-macherla', 'cctv-cables-smps-accessories-supply-macherla', 'cctv-warranty-support-claim-assistance-macherla'] },
    ],
  },
};
