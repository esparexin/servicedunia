const aboutService = require('../services/about.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

exports.getAbout = asyncHandler(async (_req, res) => {
  const about = await aboutService.getAbout();
  return sendSuccess(res, about);
});

exports.getPublicAbout = asyncHandler(async (_req, res) => {
  const about = await aboutService.getPublicAbout();
  return sendSuccess(res, about);
});

exports.updateAbout = asyncHandler(async (req, res) => {
  const about = await aboutService.updateAbout(req.body, req.admin);
  return sendSuccess(res, about);
});

exports.updateAboutStatus = asyncHandler(async (req, res) => {
  const about = await aboutService.updateAboutStatus(req.body.status, req.admin);
  return sendSuccess(res, about);
});
