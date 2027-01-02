const { CONTENT_STATUS, DEVICE_TYPES, FULFILLMENT_MODES, NON_GST_NOTICE, PAYMENT_METHODS } = require('../constants');
const DeskConfig = require('../models/deskConfig.model');
const DeviceBrand = require('../models/deviceBrand.model');
const { DEFAULT_DEVICE_BRANDS } = require('./defaultBrandsData');

const {
  LAPTOP,
  DESKTOP,
  MACBOOK,
  STORAGE,
  MONITOR,
  PRINTER,
  NETWORKING,
  CCTV,
  MOBILE_PHONE,
} = DEVICE_TYPES;

const VALID_DEVICE_TYPE_SET = new Set(Object.values(DEVICE_TYPES));

const DEFAULT_COMMON_PROBLEM_PRESETS = [
  { key: 'no_power', label: 'Device not turning on', deviceTypes: [LAPTOP, DESKTOP, MACBOOK, MONITOR, PRINTER, CCTV] },
  { key: 'not_charging', label: 'Battery not charging', deviceTypes: [LAPTOP, MACBOOK, MOBILE_PHONE] },
  { key: 'no_display', label: 'Black screen or no display', deviceTypes: [LAPTOP, DESKTOP, MACBOOK, MONITOR] },
  { key: 'display_damage', label: 'Cracked or flickering screen', deviceTypes: [LAPTOP, MACBOOK, MONITOR, MOBILE_PHONE] },
  { key: 'slow_performance', label: 'Slow performance', deviceTypes: [LAPTOP, DESKTOP, MACBOOK] },
  { key: 'frequent_restart', label: 'Frequent restart', deviceTypes: [LAPTOP, DESKTOP, MACBOOK] },
  { key: 'overheating', label: 'Overheating', deviceTypes: [LAPTOP, DESKTOP, MACBOOK] },
  { key: 'keyboard_fault', label: 'Keyboard not working', deviceTypes: [LAPTOP, MACBOOK] },
  { key: 'battery_drain', label: 'Battery draining quickly', deviceTypes: [LAPTOP, MACBOOK, MOBILE_PHONE] },
  { key: 'storage_not_detected', label: 'Storage not detected', deviceTypes: [STORAGE, LAPTOP, DESKTOP, MACBOOK, CCTV] },
  { key: 'data_loss', label: 'Data loss / accidental format', deviceTypes: [STORAGE, LAPTOP, DESKTOP, MACBOOK, CCTV] },
  { key: 'liquid_damage', label: 'Liquid damage', deviceTypes: [LAPTOP, MACBOOK, MOBILE_PHONE] },
  { key: 'boot_failure', label: 'Boot failure / OS error', deviceTypes: [LAPTOP, DESKTOP, MACBOOK] },
  { key: 'wireless_fault', label: 'Wi-Fi or Bluetooth failure', deviceTypes: [LAPTOP, DESKTOP, MACBOOK, NETWORKING, CCTV] },
  { key: 'hinge_body_port', label: 'Hinge, body or port damage', deviceTypes: [LAPTOP, MACBOOK, DESKTOP, MOBILE_PHONE] },
  { key: 'audio_webcam_fault', label: 'Speaker, microphone or webcam issue', deviceTypes: [LAPTOP, MACBOOK, DESKTOP] },
  { key: 'windows_software_issue', label: 'Windows error, update or malware issue', deviceTypes: [LAPTOP, DESKTOP] },
  { key: 'charging_ic_port', label: 'Charging port, DC jack or USB-C PD failure', deviceTypes: [LAPTOP, MACBOOK, MOBILE_PHONE] },
  { key: 'touchscreen_fault', label: 'Touchscreen not working or ghost touch', deviceTypes: [LAPTOP] },
  { key: 'bios_firmware_error', label: 'BIOS, UEFI or firmware corruption', deviceTypes: [LAPTOP, DESKTOP, MACBOOK] },
  { key: 'gaming_gpu_issue', label: 'Graphics glitch, GPU crash or gaming lag', deviceTypes: [LAPTOP, DESKTOP, MACBOOK] },
  { key: 'power_button_fault', label: 'Power button unresponsive or intermittent power', deviceTypes: [LAPTOP, DESKTOP, MACBOOK, CCTV] },
  { key: 'cctv_no_video', label: 'CCTV camera no video or signal loss', deviceTypes: [CCTV] },
  { key: 'cctv_dvr_hdd_error', label: 'DVR / NVR beeping or HDD recording error', deviceTypes: [CCTV] },
  { key: 'cctv_night_vision_fault', label: 'CCTV night vision / IR LEDs not working', deviceTypes: [CCTV] },
  { key: 'cctv_remote_view_offline', label: 'CCTV mobile remote viewing offline', deviceTypes: [CCTV, NETWORKING] },
  { key: 'cctv_power_cable_fault', label: 'CCTV SMPS power, BNC or PoE cable fault', deviceTypes: [CCTV] },
];

function normalizeCommonProblemPresets(list = []) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const key = String(item?.key || '').trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_');
    const label = String(item?.label || '').trim();
    const deviceTypes = Array.isArray(item?.deviceTypes)
      ? [...new Set(item.deviceTypes.filter((dt) => VALID_DEVICE_TYPE_SET.has(dt)))]
      : [];
    if (!key || !label || deviceTypes.length === 0 || seen.has(key)) continue;
    seen.add(key);
    out.push({ key, label, deviceTypes });
  }
  return out;
}

function buildDefaultDeskConfig() {
  return {
    key: 'default',
    enabledDeviceTypes: Object.values(DEVICE_TYPES),
    enabledFulfillmentModes: Object.values(FULFILLMENT_MODES),
    enabledPaymentMethods: Object.values(PAYMENT_METHODS),
    physicalConditionPresets: [
      'Good / Normal wear',
      'Minor scratches',
      'Screen / Hinge damage',
      'Liquid spill / Corrosion signs',
      'No power / Dead on arrival',
    ],
    receivedAccessoriesPresets: [
      'Charger / Power adapter',
      'Laptop bag / Sleeve',
      'Power cable',
      'USB / HDMI cable',
      'No accessories (Device only)',
    ],
    commonProblemPresets: DEFAULT_COMMON_PROBLEM_PRESETS,
    warrantyDurationPresets: [30, 90, 180, 365],
    defaultWarrantyDays: 30,
    nonGstNotice: NON_GST_NOTICE,
  };
}

function buildBrandSlug(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function normalizeModelFamilies(list = []) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const result = [];
  for (const item of list) {
    const name = String(item?.name || '').trim();
    const deviceType = String(item?.deviceType || '').trim();
    if (!name || !VALID_DEVICE_TYPE_SET.has(deviceType)) continue;
    const key = `${deviceType}:${name.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({ name, deviceType });
  }
  return result;
}

function normalizeAliases(list = []) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const raw of list) {
    const val = String(raw || '').trim();
    if (!val) continue;
    const key = val.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(val);
  }
  return out;
}

function mapSeedBrandsForInsert() {
  return DEFAULT_DEVICE_BRANDS.map((b) => ({
    ...b,
    modelFamilies: normalizeModelFamilies(b.modelFamilies || []),
    parentBrandSlug: String(b.parentBrandSlug || '').trim().toLowerCase(),
    aliases: normalizeAliases(b.aliases || []),
    relationshipNote: String(b.relationshipNote || '').trim(),
    slug: buildBrandSlug(b.name),
    deskEnabled: true,
    publicStatus: CONTENT_STATUS.DRAFT,
  }));
}

let ensureDefaultsPromise = null;

async function runEnsureDeskDefaults() {
  let config = await DeskConfig.findOne({ key: 'default' });
  if (!config) {
    try {
      config = await DeskConfig.create(buildDefaultDeskConfig());
    } catch (err) {
      if (err?.code !== 11000) throw err;
      config = await DeskConfig.findOne({ key: 'default' });
    }
  }
  const brandCount = await DeviceBrand.countDocuments();
  if (brandCount === 0) {
    try {
      await DeviceBrand.insertMany(mapSeedBrandsForInsert(), { ordered: false });
    } catch (err) {
      if (err?.code !== 11000 && err?.writeErrors?.some((w) => w.code !== 11000)) {
        throw err;
      }
    }
  }
  return config;
}

async function ensureDeskDefaults() {
  if (!ensureDefaultsPromise) {
    ensureDefaultsPromise = runEnsureDeskDefaults().finally(() => {
      ensureDefaultsPromise = null;
    });
  }
  return await ensureDefaultsPromise;
}

module.exports = {
  DEFAULT_COMMON_PROBLEM_PRESETS,
  DEFAULT_DEVICE_BRANDS,
  buildDefaultDeskConfig,
  buildBrandSlug,
  ensureDeskDefaults,
  mapSeedBrandsForInsert,
  normalizeCommonProblemPresets,
  normalizeModelFamilies,
  normalizeAliases,
};
