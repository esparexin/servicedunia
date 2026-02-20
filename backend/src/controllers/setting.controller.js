const Setting = require('../models/setting.model');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const imageService = require('../services/image.service');

/**
 * Get Settings (Public)
 */
const getSettings = asyncHandler(async (req, res) => {
    const settings = await Setting.findOne();
    return sendSuccess(res, settings || {});
});

/**
 * Upload Logo (Admin)
 */
const uploadLogo = asyncHandler(async (req, res) => {
    const type = req.params.type;
    if (!['headerLogo', 'footerLogo', 'favicon'].includes(type)) {
        throw new Error('Invalid logo type');
    }

    if (!req.file) {
        throw new Error('No file uploaded');
    }

    // Upload to Cloudinary using service
    const result = await imageService.uploadFromBuffer(req.file.buffer, 'servicedunia/settings');

    let settings = await Setting.findOne();
    if (!settings) settings = new Setting();

    settings[type] = result.secure_url;
    settings.updatedAt = Date.now();
    await settings.save();

    return sendSuccess(res, settings);
});

module.exports = {
    getSettings,
    uploadLogo
};
