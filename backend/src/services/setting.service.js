const Setting = require('../models/setting.model');
const { CONTENT_STATUS, LOGO_TYPES, MEDIA_LIMITS } = require('../constants');
const { DEFAULT_SERVICE_AREAS } = require('./defaultServiceAreasData');
const imageService = require('./image.service');
const mediaLifecycle = require('./mediaLifecycle.service');
const { normalizeGalleryInput } = require('../models/shared/gallery.schema');
const { triggerFrontendRevalidation } = require('./revalidation.service');

const slugifyArea = (name) =>
  String(name || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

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
    const aliases = Array.isArray(item?.aliases)
      ? Array.from(new Set(item.aliases.map((a) => String(a || '').trim()).filter(Boolean))).slice(0, 10)
      : [];
    out.push({
      name,
      slug,
      mandal: String(item?.mandal || '').trim(),
      district: String(item?.district || '').trim(),
      state: String(item?.state || '').trim(),
      aliases,
      geoNote: String(item?.geoNote || '').trim(),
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
  const prevHero = Array.isArray(payload.heroGallery) ? [...(settings.heroGallery || [])] : [];
  const prevCenter = Array.isArray(payload.centerGallery) ? [...(settings.centerGallery || [])] : [];
  if (Array.isArray(payload.heroGallery)) {
    settings.heroGallery = normalizeGalleryInput(payload.heroGallery, MEDIA_LIMITS.MAX_HERO_IMAGES);
  }
  if (Array.isArray(payload.centerGallery)) {
    settings.centerGallery = normalizeGalleryInput(payload.centerGallery, MEDIA_LIMITS.MAX_GALLERY_IMAGES);
  }
  settings.updatedAt = new Date();
  await settings.save();
  if (prevHero.length > 0) {
    await mediaLifecycle.cleanupStaleGalleryAssets(prevHero, settings.heroGallery);
  }
  if (prevCenter.length > 0) {
    await mediaLifecycle.cleanupStaleGalleryAssets(prevCenter, settings.centerGallery);
  }
  triggerFrontendRevalidation(['/', '/contact', '/about', '/services', '/locations/macherla']);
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
