const { BUSINESS_SETTINGS, ERROR_CODES } = require('@servicedunia/contracts');
const Setting = require('../models/setting.model');
const { APPS, AUDIT_ACTION_TYPES, CONTENT_STATUS, LOGO_TYPES, MEDIA_LIMITS } = require('../constants');
const { recordAuditEvent } = require('./audit.service');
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

function normalizeServiceAreas(list = [], existingAreas = []) {
  if (!Array.isArray(list)) return [];
  const validStatuses = new Set(Object.values(CONTENT_STATUS));
  const existingBySlug = new Map();
  const existingByName = new Map();
  for (const prev of existingAreas || []) {
    const prevSlug = slugifyArea(prev?.slug || prev?.name);
    const prevName = String(prev?.name || '').trim().toLowerCase();
    if (prevSlug) existingBySlug.set(prevSlug, prev);
    if (prevName) existingByName.set(prevName, prev);
  }
  const seen = new Set();
  const out = [];
  let hasPrimary = false;
  for (const item of list) {
    const name = String(item?.name || '').trim();
    const candidateSlug = slugifyArea(item?.slug || name);
    const existing =
      existingBySlug.get(candidateSlug) || existingByName.get(name.toLowerCase());
    const wasLocked = Boolean(existing?.slugLocked || existing?.status === CONTENT_STATUS.PUBLISHED);
    if (wasLocked && item?.slug && slugifyArea(item.slug) !== existing.slug) {
      throw Object.assign(
        new Error(`Published location slug "${existing.slug}" is permanently locked.`),
        {
          status: 409,
          code: ERROR_CODES.CONFLICT,
          fieldErrors: { serviceAreas: `Location slug "${existing.slug}" cannot be changed after publication.` },
        },
      );
    }
    const slug = wasLocked && existing?.slug ? existing.slug : candidateSlug;
    if (!name || !slug || seen.has(slug)) continue;
    seen.add(slug);
    const status = validStatuses.has(item?.status) ? item.status : CONTENT_STATUS.DRAFT;
    const slugLocked = wasLocked || Boolean(item?.slugLocked) || status === CONTENT_STATUS.PUBLISHED;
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
      slugLocked,
      isPrimary,
    });
  }
  for (const prev of existingAreas || []) {
    const prevSlug = slugifyArea(prev?.slug || prev?.name);
    const prevLocked = Boolean(prev?.slugLocked || prev?.status === CONTENT_STATUS.PUBLISHED);
    if (prevLocked && prevSlug && !seen.has(prevSlug)) {
      throw Object.assign(
        new Error(`Published location "${prevSlug}" cannot be removed without an approved redirect.`),
        {
          status: 409,
          code: ERROR_CODES.CONFLICT,
          fieldErrors: { serviceAreas: `Published location "${prevSlug}" must remain in serviceAreas.` },
        },
      );
    }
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

const updateSettings = async (payload = {}, actor = null) => {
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
    'quoteResponseTimeframe',
    'quoteTerms',
    'quoteGstin',
  ];

  for (const key of editableKeys) {
    if (typeof payload[key] === 'string') {
      settings[key] = payload[key].trim();
    }
  }
  if (typeof payload.quoteAutoIssue === 'boolean') {
    settings.quoteAutoIssue = payload.quoteAutoIssue;
  }
  if (Array.isArray(payload.serviceAreas)) {
    const existingAreas =
      Array.isArray(settings.serviceAreas) && settings.serviceAreas.length > 0
        ? settings.serviceAreas
        : DEFAULT_SERVICE_AREAS;
    settings.serviceAreas = normalizeServiceAreas(payload.serviceAreas, existingAreas);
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
  await mediaLifecycle.markMediaSaved([...(settings.heroGallery || []), ...(settings.centerGallery || [])]);
  await recordAuditEvent(
    {
      actor,
      app: APPS.ADMIN,
      action: AUDIT_ACTION_TYPES.SETTINGS_UPDATE,
      resourceType: 'Setting',
      resourceId: settings._id ? String(settings._id) : null,
      summary: `Updated site settings (${Object.keys(payload || {}).join(', ') || 'none'})`,
      metadata: { updatedKeys: Object.keys(payload || {}) },
    },
    { strict: true },
  );
  triggerFrontendRevalidation(['/', '/contact', '/about', '/services', '/locations/macherla', '/sitemap.xml']);
  return withDefaultAreas(settings);
};

const uploadLogo = async (type, fileBuffer, actor = null) => {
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
  await recordAuditEvent(
    {
      actor,
      app: APPS.ADMIN,
      action: AUDIT_ACTION_TYPES.BRAND_LOGO_UPLOAD,
      resourceType: 'Setting',
      resourceId: settings._id ? String(settings._id) : null,
      summary: `Uploaded brand asset (${type})`,
      metadata: { logoType: type },
    },
    { strict: true },
  );
  triggerFrontendRevalidation(['/', '/contact', '/about']);

  return settings;
};

const getQuoteCompanySnapshot = async () => {
  const settings = await getSettings();
  const addressParts = [
    settings.streetAddress || BUSINESS_SETTINGS.address.street,
    settings.city || BUSINESS_SETTINGS.address.city,
    settings.state || BUSINESS_SETTINGS.address.state,
    settings.postalCode || BUSINESS_SETTINGS.address.postalCode,
  ].filter(Boolean);
  return {
    companyName: settings.brandName || BUSINESS_SETTINGS.brandName,
    tradingName: BUSINESS_SETTINGS.legalName || null,
    registeredAddress: addressParts.join(', ') || null,
    contactEmail: settings.email || BUSINESS_SETTINGS.email || null,
    contactPhone: settings.phoneDisplay || BUSINESS_SETTINGS.phoneDisplay || null,
    websiteUrl: BUSINESS_SETTINGS.domain || null,
    gstin: settings.quoteGstin || null,
    logoUrl: settings.headerLogo || null,
    quotationTerms: settings.quoteTerms || null,
    bankDetails: null,
  };
};

module.exports = {
  DEFAULT_SERVICE_AREAS,
  getQuoteCompanySnapshot,
  getSettings,
  getPublicSettings,
  updateSettings,
  uploadLogo,
  normalizeServiceAreas,
};
