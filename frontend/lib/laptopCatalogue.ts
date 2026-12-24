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
  charging_ic_port: 'Charging port, DC jack or USB-C PD failure',
  touchscreen_fault: 'Touchscreen not working or ghost touch',
  bios_firmware_error: 'BIOS, UEFI or firmware corruption',
  gaming_gpu_issue: 'Graphics glitch, GPU crash or gaming lag',
  power_button_fault: 'Power button unresponsive or intermittent power',
};

export interface LaptopRepairGroup {
  id: string;
  title: string;
  note?: string;
  slugs: string[];
}

export const LAPTOP_REPAIR_GROUPS: LaptopRepairGroup[] = [
  { id: 'diagnosis', title: 'Dead Laptop & Health Diagnosis', slugs: ['laptop-diagnosis-health-check-macherla'] },
  { id: 'power', title: 'Battery, Charger, DC Jack & USB-C', slugs: ['laptop-battery-charger-dc-jack-repair'] },
  { id: 'display', title: 'Screen, Backlight & Touchscreen', slugs: ['laptop-screen-display-replacement-macherla', 'laptop-touchscreen-digitizer-repair-macherla'] },
  { id: 'motherboard', title: 'Motherboard, Power IC & BIOS', slugs: ['chip-level-laptop-motherboard-repair-macherla', 'laptop-bios-firmware-boot-recovery-macherla'] },
  { id: 'keyboard', title: 'Keyboard, Trackpad & Power Button', slugs: ['laptop-keyboard-trackpad-repair-macherla'] },
  { id: 'hinges', title: 'Hinges & Body Panel Casing', slugs: ['laptop-hinge-body-casing-repair-macherla'] },
  { id: 'cooling', title: 'Overheating, Fan & Thermal Care', slugs: ['laptop-overheating-fan-cooling-service-macherla'] },
  { id: 'ram_storage', title: 'RAM, HDD & NVMe SSD Upgrades', slugs: ['laptop-ram-ssd-storage-upgrade-macherla'] },
  { id: 'connectivity', title: 'USB, HDMI, LAN & Wi-Fi / Bluetooth', slugs: ['laptop-ports-wifi-connectivity-repair-macherla'] },
  { id: 'audio_camera', title: 'Webcam, Speaker & Microphone', slugs: ['laptop-audio-webcam-microphone-repair-macherla'] },
  { id: 'windows', title: 'Slow Laptop, Freezing & Windows OS', slugs: ['laptop-windows-os-software-repair-macherla'] },
  { id: 'liquid', title: 'Water, Spill & Accidental Damage', slugs: ['laptop-liquid-accidental-damage-repair-macherla'] },
  {
    id: 'data',
    title: 'Data Transfer & Dead-Drive Check',
    note: 'Full hard drive, SSD, or dead-device storage extraction routes to our Data Recovery service.',
    slugs: ['laptop-data-transfer-backup-recovery-macherla'],
  },
  {
    id: 'gaming',
    title: 'Gaming & Graphics Laptops',
    note: 'Gaming thermal pads, GPU diagnostics, 120Hz–240Hz display panels, and NVMe/RAM upgrades.',
    slugs: [
      'laptop-gaming-gpu-thermal-repair-macherla',
      'laptop-overheating-fan-cooling-service-macherla',
      'laptop-screen-display-replacement-macherla',
      'laptop-ram-ssd-storage-upgrade-macherla',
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
