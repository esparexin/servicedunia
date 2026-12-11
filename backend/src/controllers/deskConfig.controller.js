const deskConfigService = require('../services/deskConfig.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

exports.getDeskBootstrap = asyncHandler(async (_req, res) => {
  const data = await deskConfigService.getDeskBootstrap();
  return sendSuccess(res, data);
});

exports.updateDeskConfig = asyncHandler(async (req, res) => {
  const data = await deskConfigService.updateDeskConfig(req.body, req.admin?._id);
  return sendSuccess(res, data);
});

exports.listAdminBrands = asyncHandler(async (req, res) => {
  const result = await deskConfigService.listAdminBrandsPaginated(req.query);
  return sendSuccess(res, result);
});

exports.listPublicBrands = asyncHandler(async (req, res) => {
  const brands = await deskConfigService.listBrands({
    scope: 'public',
    deviceType: req.query.deviceType,
  });
  return sendSuccess(res, brands);
});

exports.getPublicBrandBySlug = asyncHandler(async (req, res) => {
  const brand = await deskConfigService.getPublicBrandBySlug(req.params.slug);
  return sendSuccess(res, brand);
});

exports.createBrand = asyncHandler(async (req, res) => {
  const brand = await deskConfigService.createBrand(req.body, req.admin);
  return sendSuccess(res, brand, 201);
});

exports.updateBrand = asyncHandler(async (req, res) => {
  const brand = await deskConfigService.updateBrand(req.params.id, req.body, req.admin);
  return sendSuccess(res, brand);
});

exports.updateBrandPublicStatus = asyncHandler(async (req, res) => {
  const brand = await deskConfigService.updateBrandPublicStatus(
    req.params.id,
    req.body.publicStatus,
    req.admin,
  );
  return sendSuccess(res, brand);
});
