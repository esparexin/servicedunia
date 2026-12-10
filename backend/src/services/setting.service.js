const Setting = require('../models/setting.model');
const { LOGO_TYPES } = require('../constants');
const imageService = require('./image.service');

const getSettings = async () => {
  const settings = await Setting.findOne();
  return settings || {};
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
  settings.updatedAt = new Date();
  await settings.save();
  return settings;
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

  return settings;
};

module.exports = {
  getSettings,
  updateSettings,
  uploadLogo,
};
