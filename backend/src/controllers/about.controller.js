const aboutService = require('../services/about.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

exports.getAbout = asyncHandler(async (req, res) => {
    const about = await aboutService.getAbout();
    return sendSuccess(res, about);
});

exports.getPublicAbout = asyncHandler(async (req, res) => {
    const about = await aboutService.getPublicAbout();
    return sendSuccess(res, about);
});

exports.updateAbout = asyncHandler(async (req, res) => {
    const about = await aboutService.updateAbout(req.body);
    return sendSuccess(res, about);
});
