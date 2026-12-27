import { DEVICE_TYPES, type DeviceType } from './enums.js';
import type { BrandRepairProfileDto, DeviceBrandDto } from './schemas/desk.js';
import type { ServiceDto, ServiceTechnicalGuideDto } from './schemas/catalog.js';

export const KNOWLEDGE_TOPICS = {
  LAPTOPS: 'laptops',
  MACBOOKS: 'macbooks',
  DESKTOPS: 'desktops',
  DATA_RECOVERY: 'data-recovery',
  OPERATING_SYSTEMS: 'operating-systems',
  DIAGNOSTICS_ERRORS: 'diagnostics-errors',
  UPGRADES_MAINTENANCE: 'upgrades-maintenance',
} as const;

export type KnowledgeTopic = (typeof KNOWLEDGE_TOPICS)[keyof typeof KNOWLEDGE_TOPICS];

export const KNOWLEDGE_TOPIC_LABELS: Record<KnowledgeTopic, string> = {
  laptops: 'Laptops',
  macbooks: 'MacBooks',
  desktops: 'Desktops',
  'data-recovery': 'Data Recovery',
  'operating-systems': 'Windows, macOS & Linux',
  'diagnostics-errors': 'Error Codes & Diagnostics',
  'upgrades-maintenance': 'Upgrades & Maintenance',
};

export const OS_PLATFORMS = {
  WINDOWS: 'windows',
  MACOS: 'macos',
  LINUX: 'linux',
} as const;

export type OsPlatform = (typeof OS_PLATFORMS)[keyof typeof OS_PLATFORMS];

export const OS_PLATFORM_LABELS: Record<OsPlatform, string> = {
  windows: 'Windows',
  macos: 'macOS',
  linux: 'Linux',
};

export const SAFETY_SCOPES = {
  CUSTOMER_SAFE: 'CUSTOMER_SAFE',
  MIXED_WITH_TECHNICIAN_NOTE: 'MIXED_WITH_TECHNICIAN_NOTE',
  TECHNICIAN_BENCH_ONLY: 'TECHNICIAN_BENCH_ONLY',
} as const;

export type SafetyScope = (typeof SAFETY_SCOPES)[keyof typeof SAFETY_SCOPES];

export const SAFETY_SCOPE_LABELS: Record<SafetyScope, string> = {
  CUSTOMER_SAFE: 'Safe Customer Checks',
  MIXED_WITH_TECHNICIAN_NOTE: 'Safe First Checks · Bench Repair Required for Internal Faults',
  TECHNICIAN_BENCH_ONLY: 'Technician-Only Bench Procedure',
};

export const HARDWARE_ARCHITECTURES = {
  INTEL_X86: 'INTEL_X86',
  AMD_X86: 'AMD_X86',
  APPLE_SILICON: 'APPLE_SILICON',
  INTEL_APPLE_T2: 'INTEL_APPLE_T2',
  ARM_OTHER: 'ARM_OTHER',
  UNKNOWN: 'UNKNOWN',
} as const;

export type HardwareArchitecture = (typeof HARDWARE_ARCHITECTURES)[keyof typeof HARDWARE_ARCHITECTURES];

export const ARCHITECTURE_LABELS: Record<HardwareArchitecture, string> = {
  INTEL_X86: 'Intel x86-64',
  AMD_X86: 'AMD x86-64',
  APPLE_SILICON: 'Apple Silicon (M-Series)',
  INTEL_APPLE_T2: 'Intel + Apple T2',
  ARM_OTHER: 'ARM / Snapdragon',
  UNKNOWN: 'Verify at Intake',
};

export const UPGRADE_COMPATIBILITY = {
  UPGRADABLE: 'UPGRADABLE',
  PARTIAL_SOLDERED: 'PARTIAL_SOLDERED',
  SOLDERED: 'SOLDERED',
  PROPRIETARY: 'PROPRIETARY',
  VERIFY_AT_INTAKE: 'VERIFY_AT_INTAKE',
  UNKNOWN: 'UNKNOWN',
} as const;

export type UpgradeCompatibility = (typeof UPGRADE_COMPATIBILITY)[keyof typeof UPGRADE_COMPATIBILITY];

export const UPGRADE_COMPATIBILITY_LABELS: Record<UpgradeCompatibility, string> = {
  UPGRADABLE: 'User/Bench Upgradable',
  PARTIAL_SOLDERED: '1 Slot + Soldered Bank',
  SOLDERED: 'Soldered (Not Upgradable)',
  PROPRIETARY: 'Proprietary / Model-Specific',
  VERIFY_AT_INTAKE: 'Verify by Exact Sub-Model',
  UNKNOWN: 'Unknown (Verify at Intake)',
};

export interface SymptomCatalogEntry {
  key: string;
  label: string;
  defaultCause: string;
  deviceTypes: DeviceType[];
}

const { LAPTOP, DESKTOP, MACBOOK, STORAGE, MONITOR, PRINTER, NETWORKING, MOBILE_PHONE } = DEVICE_TYPES;

export const DEFAULT_SYMPTOM_CATALOG: readonly SymptomCatalogEntry[] = [
  { key: 'no_power', label: 'Device not turning on', defaultCause: 'Faulty charger, shorted power rail, or failed power button / EC circuit', deviceTypes: [LAPTOP, DESKTOP, MACBOOK, MONITOR, PRINTER] },
  { key: 'not_charging', label: 'Battery not charging', defaultCause: 'Degraded battery cells, loose DC/USB-C port, or charging IC fault', deviceTypes: [LAPTOP, MACBOOK, MOBILE_PHONE] },
  { key: 'no_display', label: 'Black screen or no display', defaultCause: 'RAM/BIOS POST stall, loose eDP display cable, or backlight/panel fault', deviceTypes: [LAPTOP, DESKTOP, MACBOOK, MONITOR] },
  { key: 'display_damage', label: 'Cracked or flickering screen', defaultCause: 'Physical impact, hinge stress, or failing LCD/OLED panel driver', deviceTypes: [LAPTOP, MACBOOK, MONITOR, MOBILE_PHONE] },
  { key: 'slow_performance', label: 'Slow performance', defaultCause: 'Aging HDD, low RAM, thermal throttling, or background OS corruption', deviceTypes: [LAPTOP, DESKTOP, MACBOOK] },
  { key: 'frequent_restart', label: 'Frequent restart', defaultCause: 'Thermal cutoff, unstable SMPS/power rail, or OS kernel crash', deviceTypes: [LAPTOP, DESKTOP, MACBOOK] },
  { key: 'overheating', label: 'Overheating', defaultCause: 'Blocked cooling vents, dried thermal paste, or failing fan bearing', deviceTypes: [LAPTOP, DESKTOP, MACBOOK] },
  { key: 'keyboard_fault', label: 'Keyboard not working', defaultCause: 'Liquid residue, worn switch matrix, or torn keyboard flex cable', deviceTypes: [LAPTOP, MACBOOK] },
  { key: 'battery_drain', label: 'Battery draining quickly', defaultCause: 'Aged lithium cells, high cycle wear, or background power draw', deviceTypes: [LAPTOP, MACBOOK, MOBILE_PHONE] },
  { key: 'storage_not_detected', label: 'Storage not detected', defaultCause: 'Loose M.2/SATA connection, controller failure, or bad sectors', deviceTypes: [STORAGE, LAPTOP, DESKTOP, MACBOOK] },
  { key: 'data_loss', label: 'Data loss / accidental format', defaultCause: 'Accidental format, RAW partition table, bad sectors, or failed SSD controller', deviceTypes: [STORAGE, LAPTOP, DESKTOP, MACBOOK] },
  { key: 'liquid_damage', label: 'Liquid damage', defaultCause: 'Moisture shorting keyboard membranes or corroding motherboard traces', deviceTypes: [LAPTOP, MACBOOK, MOBILE_PHONE] },
  { key: 'boot_failure', label: 'Boot failure / OS error', defaultCause: 'Corrupted boot loader, failing boot drive, or OS update interruption', deviceTypes: [LAPTOP, DESKTOP, MACBOOK] },
  { key: 'wireless_fault', label: 'Wi-Fi or Bluetooth failure', defaultCause: 'Loose M.2 Wi-Fi card, damaged lid antenna wire, or driver fault', deviceTypes: [LAPTOP, DESKTOP, MACBOOK, NETWORKING] },
  { key: 'hinge_body_port', label: 'Hinge, body or port damage', defaultCause: 'Dry hinge clutch pulling brass mounts or worn I/O port pins', deviceTypes: [LAPTOP, MACBOOK, DESKTOP, MOBILE_PHONE] },
  { key: 'audio_webcam_fault', label: 'Speaker, microphone or webcam issue', defaultCause: 'Torn speaker cone, pinched lid camera cable, or privacy/driver toggle', deviceTypes: [LAPTOP, MACBOOK, DESKTOP] },
  { key: 'windows_software_issue', label: 'Windows error, update or malware issue', defaultCause: 'Corrupted Windows system files, incompatible driver, or malware', deviceTypes: [LAPTOP, DESKTOP] },
  { key: 'charging_ic_port', label: 'Charging port, DC jack or USB-C PD failure', defaultCause: 'Bent DC jack pins, damaged USB-C port, or PD controller fault', deviceTypes: [LAPTOP, MACBOOK, MOBILE_PHONE] },
  { key: 'touchscreen_fault', label: 'Touchscreen not working or ghost touch', defaultCause: 'Cracked touch digitizer, loose flex cable, or HID driver fault', deviceTypes: [LAPTOP] },
  { key: 'bios_firmware_error', label: 'BIOS, UEFI or firmware corruption', defaultCause: 'Interrupted firmware update, weak CMOS battery, or NVRAM error', deviceTypes: [LAPTOP, DESKTOP, MACBOOK] },
  { key: 'gaming_gpu_issue', label: 'Graphics glitch, GPU crash or gaming lag', defaultCause: 'Thermal throttling under load, failing GPU driver, or VRM heat', deviceTypes: [LAPTOP, DESKTOP, MACBOOK] },
  { key: 'power_button_fault', label: 'Power button unresponsive or intermittent power', defaultCause: 'Worn microswitch, keyboard-integrated switch fault, or lid sensor issue', deviceTypes: [LAPTOP, DESKTOP, MACBOOK] },
] as const;

export const SYMPTOM_LABELS: Record<string, string> = Object.fromEntries(
  DEFAULT_SYMPTOM_CATALOG.map((item) => [item.key, item.label]),
);

export const SYMPTOM_CAUSES: Record<string, string> = Object.fromEntries(
  DEFAULT_SYMPTOM_CATALOG.map((item) => [item.key, item.defaultCause]),
);

export function formatSymptomLabel(key: string): string {
  return SYMPTOM_LABELS[key] || key.replace(/_/g, ' ');
}

export function resolveBrandRepairProfile(
  brand: Pick<DeviceBrandDto, 'name' | 'repairProfile'>,
  city: string = 'Macherla',
): BrandRepairProfileDto {
  if (brand.repairProfile?.commonIssues?.length && brand.repairProfile?.modelGuidance) {
    return brand.repairProfile;
  }
  return {
    commonIssues: [
      `${brand.name} dead / no-power, DC or USB-C charging & battery swelling checks`,
      `${brand.name} LCD/LED screen, hinge mount, keyboard & touchpad service`,
      `${brand.name} overheating, cooling fan cleaning, SSD/RAM upgrade & OS recovery`,
    ],
    modelGuidance: `${brand.name} component compatibility, memory slots, and display connector pins are verified by exact model and serial number at our ${city} bench.`,
  };
}

export function resolveServiceTechnicalGuide(
  service: Pick<ServiceDto, 'symptomKeys' | 'technicalGuide'>,
  categorySlug: string,
): ServiceTechnicalGuideDto {
  const custom = service.technicalGuide;
  const symptomCauses = (service.symptomKeys || []).map((k) => SYMPTOM_CAUSES[k]).filter(Boolean);
  const possibleCauses = custom?.possibleCauses?.length
    ? custom.possibleCauses
    : symptomCauses.length > 0
      ? symptomCauses.slice(0, 3)
      : ['Component wear, connector looseness, or firmware/OS fault checked at intake'];
  const diagnosisOptions = custom?.diagnosisOptions?.length
    ? custom.diagnosisOptions
    : [
        'Free physical, port, and power inspection before disassembly',
        'Model serial and part compatibility verification',
        'Written quote and feasibility disclosure prior to repair',
      ];
  const repairVsReplace =
    custom?.repairVsReplace ||
    'Modular parts (batteries, fans, SSDs, screens, keyboards) are replaced cleanly; repairs are recommended only when safe and cost-effective.';

  const limitations = [...(custom?.limitations || [])];
  if (categorySlug === 'macbook-repair') {
    limitations.push('Apple Silicon (M-series) and T2 MacBooks use soldered/encrypted storage; data access requires a working logic board and user password.');
  } else if (categorySlug === 'data-recovery') {
    limitations.push('No data recovery outcome is guaranteed before inspection; SSD TRIM erasure and severe mechanical damage limit recoverability.');
  }
  limitations.push('Exact model compatibility and genuine-spec part availability are confirmed after intake inspection and before customer approval.');

  return { possibleCauses, diagnosisOptions, repairVsReplace, limitations };
}
