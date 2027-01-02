const settingService = require('../services/setting.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { mapSiteSettingsDto } = require('../mappers/content.mapper');

/**
 * Get Public Settings (Published locations only)
 */
const getPublicSettings = asyncHandler(async (_req, res) => {
  const settings = await settingService.getPublicSettings();
  return sendSuccess(res, mapSiteSettingsDto(settings));
});

/**
 * Get Full Settings (Admin)
 */
const getSettings = asyncHandler(async (_req, res) => {
  const settings = await settingService.getSettings();
  return sendSuccess(res, mapSiteSettingsDto(settings));
});

/**
 * Update Site & Business Settings (Admin)
 */
const updateSettings = asyncHandler(async (req, res) => {
  const settings = await settingService.updateSettings(req.body, req.admin);
  return sendSuccess(res, mapSiteSettingsDto(settings));
});

/**
 * Upload Logo (Admin)
 */
const uploadLogo = asyncHandler(async (req, res) => {
  const settings = await settingService.uploadLogo(req.params.type, req.file?.buffer, req.admin);
  return sendSuccess(res, mapSiteSettingsDto(settings));
});

module.exports = {
  getPublicSettings,
  getSettings,
  updateSettings,
  uploadLogo,
};
