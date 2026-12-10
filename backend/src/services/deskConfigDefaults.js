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

const DEFAULT_DEVICE_BRANDS = [
  { name: 'Apple', deviceTypes: [MACBOOK, LAPTOP, DESKTOP, MOBILE_PHONE], sortOrder: 10 },
  { name: 'Dell', deviceTypes: [LAPTOP, DESKTOP, MONITOR], sortOrder: 20 },
  { name: 'HP', deviceTypes: [LAPTOP, DESKTOP, MONITOR, PRINTER, SCANNER], sortOrder: 30 },
  { name: 'Lenovo', deviceTypes: [LAPTOP, DESKTOP, MONITOR, MOBILE_PHONE], sortOrder: 40 },
  { name: 'Asus', deviceTypes: [LAPTOP, DESKTOP, MOTHERBOARD, MONITOR, NETWORKING], sortOrder: 50 },
  { name: 'Acer', deviceTypes: [LAPTOP, DESKTOP, MONITOR], sortOrder: 60 },
  { name: 'MSI', deviceTypes: [LAPTOP, DESKTOP, MOTHERBOARD, MONITOR], sortOrder: 70 },
  { name: 'Samsung', deviceTypes: [LAPTOP, STORAGE, MONITOR, MOBILE_PHONE], sortOrder: 80 },
  { name: 'LG', deviceTypes: [LAPTOP, MONITOR], sortOrder: 90 },
  { name: 'Microsoft', deviceTypes: [LAPTOP], sortOrder: 100 },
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
  { name: 'Xiaomi / Redmi', deviceTypes: [MOBILE_PHONE, LAPTOP], sortOrder: 330 },
  { name: 'Vivo', deviceTypes: [MOBILE_PHONE], sortOrder: 340 },
  { name: 'Oppo', deviceTypes: [MOBILE_PHONE], sortOrder: 350 },
  { name: 'Realme', deviceTypes: [MOBILE_PHONE], sortOrder: 360 },
  { name: 'Motorola', deviceTypes: [MOBILE_PHONE], sortOrder: 370 },
  { name: 'Other / Generic', deviceTypes: [OTHER, LAPTOP, DESKTOP, MOTHERBOARD, STORAGE, MONITOR, PRINTER, SCANNER, NETWORKING, CCTV, MOBILE_PHONE], sortOrder: 999 },
];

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

function mapSeedBrandsForInsert() {
  return DEFAULT_DEVICE_BRANDS.map((b) => ({
    ...b,
    slug: buildBrandSlug(b.name),
    deskEnabled: true,
    publicStatus: CONTENT_STATUS.DRAFT,
  }));
}

module.exports = {
  DEFAULT_DEVICE_BRANDS,
  buildDefaultDeskConfig,
  buildBrandSlug,
  mapSeedBrandsForInsert,
};
