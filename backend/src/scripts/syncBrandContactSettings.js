require('dotenv').config({ path: require('node:path').resolve(__dirname, '../../.env') });
const {
  BUSINESS_SETTINGS,
  isVerifiedServiceDuniaEmbedUrl,
  isVerifiedServiceDuniaMapsUrl,
  isVerifiedServiceDuniaProfileUrl,
} = require('@servicedunia/contracts');
const Setting = require('../models/setting.model');
const { DEFAULT_SERVICE_AREAS } = require('../services/setting.service');
const { connectDB, disconnectDB } = require('../config/db');

const LEGACY_PHONE_VALUES = new Set(['+91 90307 87819', '9030787819', '919030787819']);
const LEGACY_ADDRESS_VALUES = new Set(['Main Road', 'Main road']);
const SUPERSEDED_EMBED_MARKER = '!4v1798302129656';

function buildSettingsSyncPlan(current = {}, { force = false, reconcileMissing = false } = {}) {
  const before = {
    brandName: current.brandName || '',
    email: current.email || '',
    phoneDisplay: current.phoneDisplay || '',
    whatsappNumber: current.whatsappNumber || '',
    whatsappDiagnosisMessage: current.whatsappDiagnosisMessage || '',
    openingHoursLabel: current.openingHoursLabel || '',
    streetAddress: current.streetAddress || '',
    city: current.city || '',
    district: current.district || '',
    state: current.state || '',
    stateCode: current.stateCode || '',
    postalCode: current.postalCode || '',
    googleMapsUrl: current.googleMapsUrl || '',
    googleMapsEmbedUrl: current.googleMapsEmbedUrl || '',
    googleBusinessProfileUrl: current.googleBusinessProfileUrl || '',
    headerLogo: current.headerLogo || '',
    footerLogo: current.footerLogo || '',
  };

  const patch = {};
  if (reconcileMissing) {
    if (!before.brandName) patch.brandName = BUSINESS_SETTINGS.brandName;
    if (!before.email) patch.email = BUSINESS_SETTINGS.email;
    if (!before.whatsappDiagnosisMessage) patch.whatsappDiagnosisMessage = BUSINESS_SETTINGS.whatsappDiagnosisMessage;
    if (!before.openingHoursLabel) patch.openingHoursLabel = BUSINESS_SETTINGS.openingHours.label;
  }
  const shouldReplacePhone = !before.phoneDisplay || LEGACY_PHONE_VALUES.has(before.phoneDisplay) || force;
  const shouldReplaceWa = !before.whatsappNumber || LEGACY_PHONE_VALUES.has(before.whatsappNumber) || force;
  const shouldReplaceAddr = !before.streetAddress || LEGACY_ADDRESS_VALUES.has(before.streetAddress) || force;
  const shouldReplaceMaps = !before.googleMapsUrl || !isVerifiedServiceDuniaMapsUrl(before.googleMapsUrl) || force;
  const shouldReplaceEmbed =
    !before.googleMapsEmbedUrl ||
    !isVerifiedServiceDuniaEmbedUrl(before.googleMapsEmbedUrl) ||
    before.googleMapsEmbedUrl.includes(SUPERSEDED_EMBED_MARKER) ||
    force;
  const shouldReplaceGbp = !before.googleBusinessProfileUrl || !isVerifiedServiceDuniaProfileUrl(before.googleBusinessProfileUrl) || force;

  if (shouldReplacePhone && before.phoneDisplay !== BUSINESS_SETTINGS.phoneDisplay) {
    patch.phoneDisplay = BUSINESS_SETTINGS.phoneDisplay;
  }
  if (shouldReplaceWa && before.whatsappNumber !== BUSINESS_SETTINGS.whatsappNumber) {
    patch.whatsappNumber = BUSINESS_SETTINGS.whatsappNumber;
  }
  if (shouldReplaceAddr && before.streetAddress !== BUSINESS_SETTINGS.address.street) {
    patch.streetAddress = BUSINESS_SETTINGS.address.street;
  }
  if (shouldReplaceMaps && before.googleMapsUrl !== BUSINESS_SETTINGS.googleMapsUrl) {
    patch.googleMapsUrl = BUSINESS_SETTINGS.googleMapsUrl;
  }
  if (shouldReplaceEmbed && before.googleMapsEmbedUrl !== BUSINESS_SETTINGS.googleMapsEmbedUrl) {
    patch.googleMapsEmbedUrl = BUSINESS_SETTINGS.googleMapsEmbedUrl;
  }
  if (shouldReplaceGbp && before.googleBusinessProfileUrl !== BUSINESS_SETTINGS.googleBusinessProfileUrl) {
    patch.googleBusinessProfileUrl = BUSINESS_SETTINGS.googleBusinessProfileUrl;
  }
  if (!before.city) patch.city = BUSINESS_SETTINGS.address.city;
  if (!before.district) patch.district = BUSINESS_SETTINGS.address.district;
  if (!before.state) patch.state = BUSINESS_SETTINGS.address.state;
  if (!before.stateCode) patch.stateCode = BUSINESS_SETTINGS.address.stateCode;
  if (!before.postalCode) patch.postalCode = BUSINESS_SETTINGS.address.postalCode;

  let addedServiceAreasCount = 0;
  if (reconcileMissing) {
    const currentAreas = Array.isArray(current.serviceAreas) ? current.serviceAreas : [];
    const existingSlugs = new Set(currentAreas.map((a) => String(a?.slug || '').trim().toLowerCase()).filter(Boolean));
    const missingDefaultAreas = DEFAULT_SERVICE_AREAS.filter((a) => !existingSlugs.has(a.slug)).map((a) => ({ ...a }));
    if (missingDefaultAreas.length > 0) {
      patch.serviceAreas = [...currentAreas, ...missingDefaultAreas];
      addedServiceAreasCount = missingDefaultAreas.length;
    }
  }

  return { before, patch, addedServiceAreasCount, hasChanges: Object.keys(patch).length > 0 };
}

async function syncBrandContactSettings({
  dryRun = true,
  force = false,
  reconcileMissing = true,
  model = Setting,
  connect = connectDB,
  disconnect = disconnectDB,
} = {}) {
  await connect();
  try {
    const doc = await model.findOne();
    const plan = buildSettingsSyncPlan(doc ? doc.toObject() : {}, { force, reconcileMissing });
    if (!dryRun && plan.hasChanges) {
      const target = doc || new model();
      Object.assign(target, plan.patch, { updatedAt: new Date() });
      await target.save();
    }
    return { dryRun, force, existed: Boolean(doc), ...plan };
  } finally {
    await disconnect();
  }
}

if (require.main === module) {
  const apply = process.argv.includes('--apply');
  const force = process.argv.includes('--force');
  syncBrandContactSettings({ dryRun: !apply, force })
    .then((result) => {
      console.log('Brand & contact settings sync manifest:', JSON.stringify(result, null, 2));
      process.exit(0);
    })
    .catch((err) => {
      console.error('Brand & contact settings sync failed:', err.message);
      process.exit(1);
    });
}

module.exports = { buildSettingsSyncPlan, syncBrandContactSettings };
