const { CONTENT_STATUS, DEVICE_TYPES, FULFILLMENT_MODES, NON_GST_NOTICE, PAYMENT_METHODS } = require('../constants');

const {
  LAPTOP,
  DESKTOP,
  MACBOOK,
  MOTHERBOARD,
  STORAGE,
  MONITOR,
  PRINTER,
  SCANNER,
  NETWORKING,
  CCTV,
  MOBILE_PHONE,
  OTHER,
} = DEVICE_TYPES;

const VALID_DEVICE_TYPE_SET = new Set(Object.values(DEVICE_TYPES));

const fam = (deviceType, names) => names.map((name) => ({ name, deviceType }));

const DEFAULT_DEVICE_BRANDS = [
  {
    name: 'Apple',
    deviceTypes: [MACBOOK, DESKTOP, MOBILE_PHONE],
    modelFamilies: [...fam(MACBOOK, ['MacBook Air', 'MacBook Pro']), ...fam(DESKTOP, ['iMac', 'Mac mini'])],
    sortOrder: 10,
  },
  {
    name: 'Dell',
    deviceTypes: [LAPTOP, DESKTOP, MONITOR],
    modelFamilies: [...fam(LAPTOP, ['Inspiron', 'Latitude', 'Vostro', 'XPS', 'Precision', 'Alienware']), ...fam(DESKTOP, ['OptiPlex', 'Inspiron Desktop'])],
    sortOrder: 20,
  },
  {
    name: 'HP',
    deviceTypes: [LAPTOP, DESKTOP, MONITOR, PRINTER, SCANNER],
    modelFamilies: [...fam(LAPTOP, ['Pavilion', 'Envy', 'Spectre', 'EliteBook', 'ProBook', 'Victus', 'Omen']), ...fam(DESKTOP, ['ProDesk', 'All-in-One'])],
    sortOrder: 30,
  },
  {
    name: 'Lenovo',
    deviceTypes: [LAPTOP, DESKTOP, MONITOR, MOBILE_PHONE],
    modelFamilies: [...fam(LAPTOP, ['IdeaPad', 'ThinkPad', 'ThinkBook', 'Yoga', 'Legion', 'LOQ']), ...fam(DESKTOP, ['ThinkCentre'])],
    sortOrder: 40,
  },
  {
    name: 'Asus',
    deviceTypes: [LAPTOP, DESKTOP, MOTHERBOARD, MONITOR, NETWORKING],
    modelFamilies: fam(LAPTOP, ['VivoBook', 'ZenBook', 'ROG', 'TUF Gaming']),
    sortOrder: 50,
  },
  {
    name: 'Acer',
    deviceTypes: [LAPTOP, DESKTOP, MONITOR],
    modelFamilies: fam(LAPTOP, ['Aspire', 'Swift', 'Nitro', 'Extensa', 'Predator', 'TravelMate']),
    sortOrder: 60,
  },
  {
    name: 'MSI',
    deviceTypes: [LAPTOP, DESKTOP, MOTHERBOARD, MONITOR],
    modelFamilies: fam(LAPTOP, ['Modern', 'Prestige', 'GF / Cyborg', 'Katana']),
    sortOrder: 70,
  },
  { name: 'Samsung', deviceTypes: [LAPTOP, STORAGE, MONITOR, MOBILE_PHONE], modelFamilies: fam(LAPTOP, ['Galaxy Book']), sortOrder: 80 },
  { name: 'LG', deviceTypes: [LAPTOP, MONITOR], modelFamilies: fam(LAPTOP, ['Gram']), sortOrder: 90 },
  { name: 'Microsoft', deviceTypes: [LAPTOP], modelFamilies: fam(LAPTOP, ['Surface Laptop', 'Surface Pro', 'Surface Book']), sortOrder: 100 },
  { name: 'Toshiba / Dynabook', deviceTypes: [LAPTOP], modelFamilies: fam(LAPTOP, ['Satellite', 'Tecra', 'Portégé']), sortOrder: 104 },
  { name: 'Sony / VAIO', deviceTypes: [LAPTOP], modelFamilies: fam(LAPTOP, ['VAIO']), sortOrder: 106 },
  { name: 'Honor', deviceTypes: [LAPTOP, MOBILE_PHONE], modelFamilies: fam(LAPTOP, ['MagicBook']), sortOrder: 107 },
  { name: 'Razer', deviceTypes: [LAPTOP], modelFamilies: fam(LAPTOP, ['Blade']), sortOrder: 108 },
  { name: 'Fujitsu', deviceTypes: [LAPTOP], modelFamilies: fam(LAPTOP, ['Lifebook']), sortOrder: 109 },
  { name: 'Gigabyte', deviceTypes: [LAPTOP, DESKTOP, MOTHERBOARD, MONITOR], sortOrder: 110 },
  { name: 'ASRock', deviceTypes: [MOTHERBOARD, DESKTOP], sortOrder: 120 },
  { name: 'Intel', deviceTypes: [DESKTOP, MOTHERBOARD, STORAGE], sortOrder: 130 },
  { name: 'AMD', deviceTypes: [DESKTOP, MOTHERBOARD], sortOrder: 140 },
  { name: 'Western Digital (WD)', deviceTypes: [STORAGE], sortOrder: 150 },
  { name: 'Seagate', deviceTypes: [STORAGE], sortOrder: 160 },
  { name: 'SanDisk', deviceTypes: [STORAGE], sortOrder: 170 },
  { name: 'Kingston', deviceTypes: [STORAGE], sortOrder: 180 },
  { name: 'Crucial', deviceTypes: [STORAGE], sortOrder: 190 },
  { name: 'Canon', deviceTypes: [PRINTER, SCANNER], sortOrder: 200 },
  { name: 'Epson', deviceTypes: [PRINTER, SCANNER], sortOrder: 210 },
  { name: 'Brother', deviceTypes: [PRINTER, SCANNER], sortOrder: 220 },
  { name: 'Xerox', deviceTypes: [PRINTER, SCANNER], sortOrder: 230 },
  { name: 'TP-Link', deviceTypes: [NETWORKING, CCTV], sortOrder: 240 },
  { name: 'D-Link', deviceTypes: [NETWORKING, CCTV], sortOrder: 250 },
  { name: 'Cisco', deviceTypes: [NETWORKING], sortOrder: 260 },
  { name: 'Tenda', deviceTypes: [NETWORKING], sortOrder: 270 },
  { name: 'Netgear', deviceTypes: [NETWORKING], sortOrder: 280 },
  { name: 'Hikvision', deviceTypes: [CCTV], sortOrder: 290 },
  { name: 'CP Plus', deviceTypes: [CCTV], sortOrder: 300 },
  { name: 'Dahua', deviceTypes: [CCTV], sortOrder: 310 },
  { name: 'OnePlus', deviceTypes: [MOBILE_PHONE], sortOrder: 320 },
  {
    name: 'Xiaomi / Redmi',
    deviceTypes: [MOBILE_PHONE, LAPTOP],
    modelFamilies: fam(LAPTOP, ['Mi Notebook', 'RedmiBook']),
    sortOrder: 330,
  },
  { name: 'Vivo', deviceTypes: [MOBILE_PHONE], sortOrder: 340 },
  { name: 'Oppo', deviceTypes: [MOBILE_PHONE], sortOrder: 350 },
  { name: 'Realme', deviceTypes: [MOBILE_PHONE, LAPTOP], modelFamilies: fam(LAPTOP, ['realme Book']), sortOrder: 360 },
  { name: 'Motorola', deviceTypes: [MOBILE_PHONE], sortOrder: 370 },
  { name: 'Other / Generic', deviceTypes: [OTHER, LAPTOP, DESKTOP, MOTHERBOARD, STORAGE, MONITOR, PRINTER, SCANNER, NETWORKING, CCTV, MOBILE_PHONE], sortOrder: 999 },
];

const DEFAULT_COMMON_PROBLEM_PRESETS = [
  { key: 'no_power', label: 'Device not turning on', deviceTypes: [LAPTOP, DESKTOP, MACBOOK, MONITOR, PRINTER] },
  { key: 'not_charging', label: 'Battery not charging', deviceTypes: [LAPTOP, MACBOOK, MOBILE_PHONE] },
  { key: 'no_display', label: 'Black screen or no display', deviceTypes: [LAPTOP, DESKTOP, MACBOOK, MONITOR] },
  { key: 'display_damage', label: 'Cracked or flickering screen', deviceTypes: [LAPTOP, MACBOOK, MONITOR, MOBILE_PHONE] },
  { key: 'slow_performance', label: 'Slow performance', deviceTypes: [LAPTOP, DESKTOP, MACBOOK] },
  { key: 'frequent_restart', label: 'Frequent restart', deviceTypes: [LAPTOP, DESKTOP, MACBOOK] },
  { key: 'overheating', label: 'Overheating', deviceTypes: [LAPTOP, DESKTOP, MACBOOK] },
  { key: 'keyboard_fault', label: 'Keyboard not working', deviceTypes: [LAPTOP, MACBOOK] },
  { key: 'battery_drain', label: 'Battery draining quickly', deviceTypes: [LAPTOP, MACBOOK, MOBILE_PHONE] },
  { key: 'storage_not_detected', label: 'Storage not detected', deviceTypes: [STORAGE, LAPTOP, DESKTOP, MACBOOK] },
  { key: 'data_loss', label: 'Data loss / accidental format', deviceTypes: [STORAGE, LAPTOP, DESKTOP, MACBOOK] },
  { key: 'liquid_damage', label: 'Liquid damage', deviceTypes: [LAPTOP, MACBOOK, MOBILE_PHONE] },
  { key: 'boot_failure', label: 'Boot failure / OS error', deviceTypes: [LAPTOP, DESKTOP, MACBOOK] },
  { key: 'wireless_fault', label: 'Wi-Fi or Bluetooth failure', deviceTypes: [LAPTOP, DESKTOP, MACBOOK, NETWORKING] },
  { key: 'hinge_body_port', label: 'Hinge, body or port damage', deviceTypes: [LAPTOP, MACBOOK, DESKTOP, MOBILE_PHONE] },
  { key: 'audio_webcam_fault', label: 'Speaker, microphone or webcam issue', deviceTypes: [LAPTOP, MACBOOK, DESKTOP] },
  { key: 'windows_software_issue', label: 'Windows error, update or malware issue', deviceTypes: [LAPTOP, DESKTOP] },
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

function mapSeedBrandsForInsert() {
  return DEFAULT_DEVICE_BRANDS.map((b) => ({
    ...b,
    modelFamilies: normalizeModelFamilies(b.modelFamilies || []),
    slug: buildBrandSlug(b.name),
    deskEnabled: true,
    publicStatus: CONTENT_STATUS.DRAFT,
  }));
}

module.exports = {
  DEFAULT_COMMON_PROBLEM_PRESETS,
  DEFAULT_DEVICE_BRANDS,
  buildDefaultDeskConfig,
  buildBrandSlug,
  normalizeCommonProblemPresets,
  normalizeModelFamilies,
  mapSeedBrandsForInsert,
};
