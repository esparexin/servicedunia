const Setting = require('../models/setting.model');
const { LOGO_TYPES } = require('../constants');
const imageService = require('./image.service');

const getSettings = async () => {
  const settings = await Setting.findOne();
  return settings || {};
};

const uploadLogo = async (type, fileBuffer) => {
  if (!LOGO_TYPES.includes(type)) {
    throw Object.assign(new Error('Invalid logo type'), { status: 400 });
  }
  if (!fileBuffer) {
    throw Object.assign(new Error('No file uploaded'), { status: 400 });
  }

  const result = await imageService.uploadFromBuffer(fileBuffer, 'servicedunia/settings');

  let settings = await Setting.findOne();
  if (!settings) settings = new Setting();

  settings[type] = result.secure_url;
  settings.updatedAt = new Date();
  await settings.save();

  return settings;
};

module.exports = {
  getSettings,
  uploadLogo,
};
