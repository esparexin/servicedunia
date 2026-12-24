const Setting = require('../models/setting.model');
const { CONTENT_STATUS, LOGO_TYPES } = require('../constants');
const imageService = require('./image.service');
const { triggerFrontendRevalidation } = require('./revalidation.service');

const slugifyArea = (name) =>
  String(name || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const DEFAULT_SERVICE_AREAS = [
  { name: 'Macherla', slug: 'macherla', district: 'Palnadu', state: 'Andhra Pradesh', status: CONTENT_STATUS.PUBLISHED, isPrimary: true },
  { name: 'Rentachintala', slug: 'rentachintala', district: 'Palnadu', state: 'Andhra Pradesh', status: CONTENT_STATUS.DRAFT, isPrimary: false },
  { name: 'Gurazala', slug: 'gurazala', district: 'Palnadu', state: 'Andhra Pradesh', status: CONTENT_STATUS.DRAFT, isPrimary: false },
  { name: 'Dachepalli', slug: 'dachepalli', district: 'Palnadu', state: 'Andhra Pradesh', status: CONTENT_STATUS.DRAFT, isPrimary: false },
  { name: 'Durgi', slug: 'durgi', district: 'Palnadu', state: 'Andhra Pradesh', status: CONTENT_STATUS.DRAFT, isPrimary: false },
  { name: 'Piduguralla', slug: 'piduguralla', district: 'Palnadu', state: 'Andhra Pradesh', status: CONTENT_STATUS.DRAFT, isPrimary: false },
  { name: 'Karempudi', slug: 'karempudi', district: 'Palnadu', state: 'Andhra Pradesh', status: CONTENT_STATUS.DRAFT, isPrimary: false },
  { name: 'Veldurthi', slug: 'veldurthi', district: 'Palnadu', state: 'Andhra Pradesh', status: CONTENT_STATUS.DRAFT, isPrimary: false },
  { name: 'Nagarjuna Sagar', slug: 'nagarjuna-sagar', district: 'Palnadu / Nalgonda (Confirm locality & state)', state: '', status: CONTENT_STATUS.DRAFT, isPrimary: false },
  { name: 'Narasaraopet', slug: 'narasaraopet', district: 'Palnadu', state: 'Andhra Pradesh', status: CONTENT_STATUS.DRAFT, isPrimary: false },
  { name: 'Sattenapalle', slug: 'sattenapalle', district: 'Palnadu', state: 'Andhra Pradesh', status: CONTENT_STATUS.DRAFT, isPrimary: false },
  { name: 'Vinukonda', slug: 'vinukonda', district: 'Palnadu', state: 'Andhra Pradesh', status: CONTENT_STATUS.DRAFT, isPrimary: false },
];

function normalizeServiceAreas(list = []) {
  if (!Array.isArray(list)) return [];
  const validStatuses = new Set(Object.values(CONTENT_STATUS));
  const seen = new Set();
  const out = [];
  let hasPrimary = false;
  for (const item of list) {
    const name = String(item?.name || '').trim();
    const slug = slugifyArea(item?.slug || name);
    if (!name || !slug || seen.has(slug)) continue;
    seen.add(slug);
    const status = validStatuses.has(item?.status) ? item.status : CONTENT_STATUS.DRAFT;
    const isPrimary = Boolean(item?.isPrimary) && !hasPrimary;
    if (isPrimary) hasPrimary = true;
    out.push({
      name,
      slug,
      district: String(item?.district || '').trim(),
      state: String(item?.state || '').trim(),
      status,
      isPrimary,
    });
  }
  return out;
}

const withDefaultAreas = (doc) => {
  const plain = doc && typeof doc.toObject === 'function' ? doc.toObject() : { ...(doc || {}) };
  if (!Array.isArray(plain.serviceAreas) || plain.serviceAreas.length === 0) {
    plain.serviceAreas = DEFAULT_SERVICE_AREAS.map((a) => ({ ...a }));
  }
  return plain;
};

const getSettings = async () => {
  const settings = await Setting.findOne();
  return withDefaultAreas(settings);
};

const getPublicSettings = async () => {
  const settings = await getSettings();
  return {
    ...settings,
    serviceAreas: (settings.serviceAreas || []).filter((area) => area.status === CONTENT_STATUS.PUBLISHED),
  };
};

const updateSettings = async (payload = {}) => {
  let settings = await Setting.findOne();
  if (!settings) settings = new Setting();

  const editableKeys = [
    'brandName',
    'phoneDisplay',
    'whatsappNumber',
    'whatsappDiagnosisMessage',
    'email',
    'streetAddress',
    'city',
    'district',
    'state',
    'stateCode',
    'postalCode',
    'openingHoursLabel',
    'googleMapsUrl',
    'googleMapsEmbedUrl',
    'googleBusinessProfileUrl',
    'gtmId',
    'ga4MeasurementId',
    'gscVerification',
    'bingVerification',
  ];

  for (const key of editableKeys) {
    if (typeof payload[key] === 'string') {
      settings[key] = payload[key].trim();
    }
  }
  if (Array.isArray(payload.serviceAreas)) {
    settings.serviceAreas = normalizeServiceAreas(payload.serviceAreas);
  }
  settings.updatedAt = new Date();
  await settings.save();
  triggerFrontendRevalidation(['/', '/contact', '/about', '/services']);
  return withDefaultAreas(settings);
};

const uploadLogo = async (type, fileBuffer) => {
  if (!LOGO_TYPES.includes(type)) {
    throw Object.assign(new Error('Invalid logo type'), { status: 400 });
  }
  if (!fileBuffer) {
    throw Object.assign(new Error('No file uploaded'), { status: 400 });
  }

  const result = await imageService.uploadFromBuffer(fileBuffer, 'servicedunia/branding');

  let settings = await Setting.findOne();
  if (!settings) settings = new Setting();

  settings[type] = result.secure_url;
  settings.updatedAt = new Date();
  await settings.save();
  triggerFrontendRevalidation(['/', '/contact', '/about']);

  return settings;
};

module.exports = {
  DEFAULT_SERVICE_AREAS,
  getSettings,
  getPublicSettings,
  updateSettings,
  uploadLogo,
  normalizeServiceAreas,
};
