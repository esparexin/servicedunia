const settingService = require('../services/setting.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

/**
 * Get Public Settings (Published locations only)
 */
const getPublicSettings = asyncHandler(async (_req, res) => {
  const settings = await settingService.getPublicSettings();
  return sendSuccess(res, settings);
});

/**
 * Get Full Settings (Admin)
 */
const getSettings = asyncHandler(async (_req, res) => {
  const settings = await settingService.getSettings();
  return sendSuccess(res, settings);
});

/**
 * Update Site & Business Settings (Admin)
 */
const updateSettings = asyncHandler(async (req, res) => {
  const settings = await settingService.updateSettings(req.body);
  return sendSuccess(res, settings);
});

/**
 * Upload Logo (Admin)
 */
const uploadLogo = asyncHandler(async (req, res) => {
  const settings = await settingService.uploadLogo(req.params.type, req.file?.buffer);
  return sendSuccess(res, settings);
});

module.exports = {
  getPublicSettings,
  getSettings,
  updateSettings,
  uploadLogo,
};
