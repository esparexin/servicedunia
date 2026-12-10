import type { DeviceBrandDto, ServiceBrandSummaryDto, ServiceDto } from '@servicedunia/contracts';

export const SYMPTOM_LABELS: Record<string, string> = {
  no_power: 'Device not turning on',
  not_charging: 'Battery not charging',
  no_display: 'Black screen or no display',
  display_damage: 'Cracked or flickering screen',
  slow_performance: 'Slow performance',
  frequent_restart: 'Frequent restart / shutdown',
  overheating: 'Overheating / fan noise',
  keyboard_fault: 'Keyboard or key issue',
  battery_drain: 'Battery draining quickly',
  storage_not_detected: 'Storage not detected',
  data_loss: 'Data loss / accidental format',
  liquid_damage: 'Liquid spill / moisture',
  boot_failure: 'Boot failure / OS error',
  wireless_fault: 'Wi-Fi or Bluetooth issue',
  hinge_body_port: 'Hinge, body or port damage',
  audio_webcam_fault: 'Speaker, mic or webcam issue',
  windows_software_issue: 'Windows, driver or malware issue',
};

export interface LaptopRepairGroup {
  id: string;
  title: string;
  note?: string;
  slugs: string[];
}

export const LAPTOP_REPAIR_GROUPS: LaptopRepairGroup[] = [
  { id: 'diagnosis', title: 'Diagnosis & Health Check', slugs: ['laptop-diagnosis-health-check-macherla'] },
  { id: 'power', title: 'Power, Battery & Charging', slugs: ['laptop-battery-charger-dc-jack-repair'] },
  { id: 'display', title: 'Screen & Display', slugs: ['laptop-screen-display-replacement-macherla'] },
  { id: 'motherboard', title: 'Motherboard & Graphics', slugs: ['chip-level-laptop-motherboard-repair-macherla'] },
  { id: 'keyboard', title: 'Keyboard & Touchpad', slugs: ['laptop-keyboard-trackpad-hinge-repair'] },
  { id: 'hinges', title: 'Hinges & Body Casing', slugs: ['laptop-hinge-body-casing-repair-macherla'] },
  { id: 'cooling', title: 'Heating, Fan & Cleaning', slugs: ['laptop-overheating-fan-liquid-spill-service'] },
  { id: 'ram_storage', title: 'RAM & Storage Upgrades', slugs: ['laptop-ram-ssd-storage-upgrade-macherla'] },
  { id: 'connectivity', title: 'Ports, Wi-Fi & Connectivity', slugs: ['laptop-ports-wifi-connectivity-repair-macherla'] },
  { id: 'audio_camera', title: 'Audio, Webcam & Microphone', slugs: ['laptop-audio-webcam-microphone-repair-macherla'] },
  { id: 'windows', title: 'Windows & Software', slugs: ['laptop-windows-os-software-repair-macherla'] },
  { id: 'liquid', title: 'Liquid & Accidental Damage', slugs: ['laptop-liquid-accidental-damage-repair-macherla'] },
  {
    id: 'data',
    title: 'Data Transfer & Recovery',
    note: 'Full hard drive, SSD, or clicking-drive recovery routes to our Data Recovery service.',
    slugs: ['laptop-data-transfer-backup-recovery-macherla'],
  },
  {
    id: 'gaming',
    title: 'Gaming & Workstation Laptops',
    note: 'Gaming throttling, 120Hz–240Hz display panels, dual-fan cooling, and NVMe/RAM upgrades reuse verified services below.',
    slugs: [
      'laptop-overheating-fan-liquid-spill-service',
      'laptop-screen-display-replacement-macherla',
      'laptop-ram-ssd-storage-upgrade-macherla',
      'laptop-diagnosis-health-check-macherla',
    ],
  },
];

export const DEFAULT_TECHNICIAN_CHECKS = [
  'Physical, port, and charger continuity inspection before disassembly',
  'Model serial and part compatibility check (connectors, mounts, or memory slots)',
  'Diagnostic bench test and clear written approval quote with zero fee for fruitless checks',
];

export function formatSymptomLabel(key: string): string {
  return SYMPTOM_LABELS[key] || key.replace(/_/g, ' ');
}

export function getPublishedServiceBrands(service: ServiceDto): ServiceBrandSummaryDto[] {
  return (service.supportedBrands || []).filter(
    (b): b is ServiceBrandSummaryDto =>
      typeof b === 'object' && b !== null && (!b.publicStatus || b.publicStatus === 'PUBLISHED'),
  );
}

export function filterServicesByBrand(services: ServiceDto[], brandSlug?: string): ServiceDto[] {
  if (!brandSlug) return services;
  const normalized = brandSlug.trim().toLowerCase();
  return services.filter((svc) => getPublishedServiceBrands(svc).some((b) => b.slug?.toLowerCase() === normalized));
}

export function getPublishedLaptopBrands(brands: DeviceBrandDto[]): DeviceBrandDto[] {
  return brands.filter((b) => b.publicStatus === 'PUBLISHED' && b.slug !== 'apple');
}

export function getBrandLaptopFamilies(brand: DeviceBrandDto): string[] {
  return (brand.modelFamilies || [])
    .filter((f) => !f.deviceType || f.deviceType === 'LAPTOP')
    .map((f) => f.name);
}

export function getServiceLimitations(service: ServiceDto): string[] {
  const limits: string[] = [];
  if (service.slug === 'laptop-ram-ssd-storage-upgrade-macherla') {
    limits.push('Models with soldered LPDDR memory (e.g., XPS, Yoga, Swift, Surface Laptop/Pro, Gram, Galaxy Book) cannot add RAM; slot count is checked first.');
  }
  if (service.slug === 'laptop-screen-display-replacement-macherla') {
    limits.push('Panel replacement depends on connector pins (30/40-pin eDP), resolution, refresh rate, and glued touchscreen assembly availability.');
  }
  if (service.slug === 'laptop-battery-charger-dc-jack-repair') {
    limits.push('USB-C charging repair applies only where USB-C Power Delivery is supported by the laptop motherboard.');
  }
  limits.push('Exact model compatibility and genuine-spec part availability are confirmed after intake inspection and before customer approval.');
  return limits;
}
