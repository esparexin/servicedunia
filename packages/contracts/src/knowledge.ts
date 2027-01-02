import { DEVICE_TYPES, type DeviceType } from './enums.js';
import type { BrandRepairProfileDto, DeviceBrandDto } from './schemas/desk.js';
import type { ServiceDto, ServiceTechnicalGuideDto } from './schemas/catalog.js';
import type { VerificationSourceDto } from './schemas/common.js';
import { DEFAULT_BRAND_PROFILES } from './brand-profiles.js';
import { DEFAULT_SERVICE_TECHNICAL_GUIDES } from './service-guides.js';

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

export const OS_PLATFORMS = { WINDOWS: 'windows', MACOS: 'macos', LINUX: 'linux' } as const;
export type OsPlatform = (typeof OS_PLATFORMS)[keyof typeof OS_PLATFORMS];
export const OS_PLATFORM_LABELS: Record<OsPlatform, string> = { windows: 'Windows', macos: 'macOS', linux: 'Linux' };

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

const { LAPTOP, DESKTOP, MACBOOK, STORAGE, MONITOR, PRINTER, NETWORKING, CCTV, MOBILE_PHONE } = DEVICE_TYPES;

export const DEFAULT_SYMPTOM_CATALOG: readonly SymptomCatalogEntry[] = [
  { key: 'no_power', label: 'Device not turning on', defaultCause: 'Faulty charger, shorted power rail, or failed power button / EC circuit', deviceTypes: [LAPTOP, DESKTOP, MACBOOK, MONITOR, PRINTER, CCTV] },
  { key: 'not_charging', label: 'Battery not charging', defaultCause: 'Degraded battery cells, loose DC/USB-C port, or charging IC fault', deviceTypes: [LAPTOP, MACBOOK, MOBILE_PHONE] },
  { key: 'no_display', label: 'Black screen or no display', defaultCause: 'RAM/BIOS POST stall, loose eDP display cable, or backlight/panel fault', deviceTypes: [LAPTOP, DESKTOP, MACBOOK, MONITOR] },
  { key: 'display_damage', label: 'Cracked or flickering screen', defaultCause: 'Physical impact, hinge stress, or failing LCD/OLED panel driver', deviceTypes: [LAPTOP, MACBOOK, MONITOR, MOBILE_PHONE] },
  { key: 'slow_performance', label: 'Slow performance', defaultCause: 'Aging HDD, low RAM, thermal throttling, or background OS corruption', deviceTypes: [LAPTOP, DESKTOP, MACBOOK] },
  { key: 'frequent_restart', label: 'Frequent restart', defaultCause: 'Thermal cutoff, unstable SMPS/power rail, or OS kernel crash', deviceTypes: [LAPTOP, DESKTOP, MACBOOK] },
  { key: 'overheating', label: 'Overheating', defaultCause: 'Blocked cooling vents, dried thermal paste, or failing fan bearing', deviceTypes: [LAPTOP, DESKTOP, MACBOOK] },
  { key: 'keyboard_fault', label: 'Keyboard not working', defaultCause: 'Liquid residue, worn switch matrix, or torn keyboard flex cable', deviceTypes: [LAPTOP, MACBOOK] },
  { key: 'battery_drain', label: 'Battery draining quickly', defaultCause: 'Aged lithium cells, high cycle wear, or background power draw', deviceTypes: [LAPTOP, MACBOOK, MOBILE_PHONE] },
  { key: 'storage_not_detected', label: 'Storage not detected', defaultCause: 'Loose M.2/SATA connection, controller lock, or failing NAND/drive', deviceTypes: [STORAGE, LAPTOP, DESKTOP, MACBOOK, CCTV] },
  { key: 'data_loss', label: 'Data loss / accidental format', defaultCause: 'Accidental format, RAW partition table, bad sectors, or failed SSD controller', deviceTypes: [STORAGE, LAPTOP, DESKTOP, MACBOOK, CCTV] },
  { key: 'liquid_damage', label: 'Liquid damage', defaultCause: 'Moisture shorting keyboard membranes or corroding motherboard traces', deviceTypes: [LAPTOP, MACBOOK, MOBILE_PHONE] },
  { key: 'boot_failure', label: 'Boot failure / OS error', defaultCause: 'Corrupted boot loader, failing boot drive, or OS update interruption', deviceTypes: [LAPTOP, DESKTOP, MACBOOK] },
  { key: 'wireless_fault', label: 'Wi-Fi or Bluetooth failure', defaultCause: 'Loose M.2 Wi-Fi card, damaged lid antenna wire, or driver fault', deviceTypes: [LAPTOP, DESKTOP, MACBOOK, NETWORKING, CCTV] },
  { key: 'hinge_body_port', label: 'Hinge, body or port damage', defaultCause: 'Dry hinge clutch pulling brass mounts or worn I/O port pins', deviceTypes: [LAPTOP, MACBOOK, DESKTOP, MOBILE_PHONE] },
  { key: 'audio_webcam_fault', label: 'Speaker, microphone or webcam issue', defaultCause: 'Torn speaker cone, pinched lid camera cable, or privacy/driver toggle', deviceTypes: [LAPTOP, MACBOOK, DESKTOP] },
  { key: 'windows_software_issue', label: 'Windows error, update or malware issue', defaultCause: 'Corrupted Windows system files, incompatible driver, or malware', deviceTypes: [LAPTOP, DESKTOP] },
  { key: 'charging_ic_port', label: 'Charging port, DC jack or USB-C PD failure', defaultCause: 'Bent DC jack pins, damaged USB-C port, or PD controller fault', deviceTypes: [LAPTOP, MACBOOK, MOBILE_PHONE] },
  { key: 'touchscreen_fault', label: 'Touchscreen not working or ghost touch', defaultCause: 'Cracked touch digitizer, loose flex cable, or HID driver fault', deviceTypes: [LAPTOP] },
  { key: 'bios_firmware_error', label: 'BIOS, UEFI or firmware corruption', defaultCause: 'Interrupted firmware update, weak CMOS battery, or NVRAM error', deviceTypes: [LAPTOP, DESKTOP, MACBOOK] },
  { key: 'gaming_gpu_issue', label: 'Graphics glitch, GPU crash or gaming lag', defaultCause: 'Thermal throttling under load, failing GPU driver, or VRM heat', deviceTypes: [LAPTOP, DESKTOP, MACBOOK] },
  { key: 'power_button_fault', label: 'Power button unresponsive or intermittent power', defaultCause: 'Worn microswitch, keyboard-integrated switch fault, or lid sensor issue', deviceTypes: [LAPTOP, DESKTOP, MACBOOK, CCTV] },
  { key: 'cctv_no_video', label: 'CCTV camera no video or signal loss', defaultCause: 'Weak 12V SMPS, loose BNC/RJ45 connector, or surge-damaged camera feed', deviceTypes: [CCTV] },
  { key: 'cctv_dvr_hdd_error', label: 'DVR / NVR beeping or HDD recording error', defaultCause: 'Failing 3.5-inch surveillance HDD or non-24x7 drive causing recording errors', deviceTypes: [CCTV] },
  { key: 'cctv_night_vision_fault', label: 'CCTV night vision / IR LEDs not working', defaultCause: 'Underpowered 12V SMPS under night IR load or degraded IR/photoresistor module', deviceTypes: [CCTV] },
  { key: 'cctv_remote_view_offline', label: 'CCTV mobile remote viewing offline', defaultCause: 'LAN/router DNS change, DHCP IP drift, or offline DVR/NVR P2P status', deviceTypes: [CCTV, NETWORKING] },
  { key: 'cctv_power_cable_fault', label: 'CCTV SMPS power, BNC or PoE cable fault', defaultCause: 'Oxidized outdoor DC/BNC joints, pinched coaxial/Cat6 cable, or PoE drop', deviceTypes: [CCTV] },
] as const;

export const SYMPTOM_LABELS: Record<string, string> = Object.fromEntries(DEFAULT_SYMPTOM_CATALOG.map((item) => [item.key, item.label]));
export const SYMPTOM_CAUSES: Record<string, string> = Object.fromEntries(DEFAULT_SYMPTOM_CATALOG.map((item) => [item.key, item.defaultCause]));

export function formatSymptomLabel(key: string): string {
  return SYMPTOM_LABELS[key] || key.replace(/_/g, ' ');
}

const cleanTextList = (arr: unknown): string[] =>
  Array.isArray(arr) ? arr.map((s) => (typeof s === 'string' ? s.trim() : '')).filter(Boolean) : [];
const cleanText = (val: unknown): string => (typeof val === 'string' ? val.trim() : '');

export function parseCsvTokens(raw: string, max: number = 15): string[] {
  return Array.from(new Set(raw.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean))).slice(0, max);
}

export function formatVerificationSources(sources?: VerificationSourceDto[]): string {
  return (sources || []).map((s) => `${s.label} | ${s.url}`).join('\n');
}

export function parseVerificationSources(raw: string): VerificationSourceDto[] {
  return raw.split('\n').map((line) => line.split('|').map((p) => p.trim()))
    .filter(([label, url]) => Boolean(label && url && /^https?:\/\//i.test(url))).slice(0, 6)
    .map(([label, url]) => ({ label, url }));
}

function getFallbackBrandProfile(
  brand: Pick<DeviceBrandDto, 'name' | 'slug' | 'parentBrandSlug'>,
  city: string,
  isCctvBrand: boolean,
): BrandRepairProfileDto {
  const slug = brand.slug.toLowerCase();
  if (DEFAULT_BRAND_PROFILES[slug]) return DEFAULT_BRAND_PROFILES[slug];
  if (brand.parentBrandSlug && DEFAULT_BRAND_PROFILES[brand.parentBrandSlug]) return DEFAULT_BRAND_PROFILES[brand.parentBrandSlug];
  if (isCctvBrand) {
    return {
      commonIssues: [
        `${brand.name} CCTV camera no-video, IR night-vision blackout & BNC/PoE link drops`,
        `${brand.name} DVR/NVR beeping, surveillance HDD errors & 12V SMPS power faults`,
        `${brand.name} mobile P2P remote viewing offline fixes & multi-camera expansion`,
      ],
      modelGuidance: `${brand.name} camera resolution, DVR/NVR channel capacity, PoE budget, and cabling compatibility are verified prior to installation or repair at our ${city} centre.`,
    };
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

/** Deterministic DB-first brand repair profile with safe partial merge and transitional fallback. */
export function resolveBrandRepairProfile(
  brand: Pick<DeviceBrandDto, 'name' | 'slug' | 'parentBrandSlug' | 'repairProfile'>,
  city: string = 'Macherla',
  isCctvBrand: boolean = false,
): BrandRepairProfileDto {
  const fallback = getFallbackBrandProfile(brand, city, isCctvBrand);
  const dbIssues = cleanTextList(brand.repairProfile?.commonIssues);
  const dbGuidance = cleanText(brand.repairProfile?.modelGuidance);
  if (dbIssues.length === 0 && !dbGuidance) return fallback;
  return { commonIssues: dbIssues.length > 0 ? dbIssues : fallback.commonIssues, modelGuidance: dbGuidance || fallback.modelGuidance };
}

/** Deterministic DB-first service technical guide with safe partial merge and transitional fallback. */
export function resolveServiceTechnicalGuide(
  service: Pick<ServiceDto, 'slug' | 'symptomKeys' | 'technicalGuide'>,
  categorySlug: string,
): ServiceTechnicalGuideDto {
  const db = service.technicalGuide;
  const fallback = DEFAULT_SERVICE_TECHNICAL_GUIDES[service.slug] || {};
  const symptomCauses = (service.symptomKeys || []).map((k) => SYMPTOM_CAUSES[k]).filter(Boolean);
  const dbCauses = cleanTextList(db?.possibleCauses);
  const dbDiagnosis = cleanTextList(db?.diagnosisOptions);
  const dbLimits = cleanTextList(db?.limitations);
  const possibleCauses = dbCauses.length > 0 ? dbCauses
    : fallback.possibleCauses?.length ? fallback.possibleCauses
      : symptomCauses.length > 0 ? symptomCauses.slice(0, 3)
        : ['Component wear, connector looseness, or firmware/OS fault checked at intake'];
  const diagnosisOptions = dbDiagnosis.length > 0 ? dbDiagnosis
    : fallback.diagnosisOptions?.length ? fallback.diagnosisOptions
      : [
          'Free physical, port, and power inspection before disassembly',
          'Model serial and part compatibility verification',
          'Written quote and feasibility disclosure prior to repair',
        ];
  const repairVsReplace = cleanText(db?.repairVsReplace)
    || fallback.repairVsReplace
    || 'Modular parts (batteries, fans, SSDs, screens, keyboards) are replaced cleanly; repairs are recommended only when safe and cost-effective.';
  const costAndWarranty = cleanText(db?.costAndWarranty)
    || fallback.costAndWarranty
    || 'Cost and turnaround depend on exact model part availability and fault scope. Written estimates, timelines, and applicable repair warranty terms are shared on your Job Sheet before paid work.';
  const limitations = [...(dbLimits.length > 0 ? dbLimits : fallback.limitations || [])];
  if (categorySlug === 'macbook-repair') limitations.push('Apple Silicon (M-series) and T2 MacBooks use soldered/encrypted storage; data access requires a working logic board and user password.');
  else if (categorySlug === 'data-recovery') limitations.push('No data recovery outcome is guaranteed before inspection; SSD TRIM erasure and severe mechanical damage limit recoverability.');
  else if (categorySlug === 'cctv-service') limitations.push('ServiceDunia is an independent CCTV sales, installation, and repair provider—not an authorised manufacturer depot. Final pricing, availability, and warranty terms are confirmed before work.');
  limitations.push('Exact model compatibility and genuine-spec part availability are confirmed after intake inspection and before customer approval.');
  return { possibleCauses, diagnosisOptions, repairVsReplace, costAndWarranty, limitations };
}
