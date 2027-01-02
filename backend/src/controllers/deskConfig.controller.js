const { deviceBrandDtoSchema, sharedRepairOptionsDtoSchema } = require('@servicedunia/contracts');
const deskConfigService = require('../services/deskConfig.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { mapDeskBootstrapDto, mapDeviceBrandDto, mapOpsPaginatedDto } = require('../mappers/operations.mapper');

exports.getDeskBootstrap = asyncHandler(async (_req, res) => {
  const data = await deskConfigService.getDeskBootstrap();
  return sendSuccess(res, mapDeskBootstrapDto(data));
});

exports.getSharedRepairOptions = asyncHandler(async (_req, res) => {
  const data = await deskConfigService.getSharedRepairOptions();
  return sendSuccess(
    res,
    sharedRepairOptionsDtoSchema.parse({
      brands: (data.brands || []).map(mapDeviceBrandDto),
      commonProblemPresets: data.commonProblemPresets || [],
    }),
  );
});

exports.updateDeskConfig = asyncHandler(async (req, res) => {
  const data = await deskConfigService.updateDeskConfig(req.body, req.admin);
  return sendSuccess(res, mapDeskBootstrapDto(data));
});

exports.listAdminBrands = asyncHandler(async (req, res) => {
  const result = await deskConfigService.listAdminBrandsPaginated(req.query);
  return sendSuccess(res, mapOpsPaginatedDto(result, deviceBrandDtoSchema, mapDeviceBrandDto));
});

exports.listPublicBrands = asyncHandler(async (req, res) => {
  const brands = await deskConfigService.listBrands({
    scope: 'public',
    deviceType: req.query.deviceType,
  });
  return sendSuccess(res, brands.map(mapDeviceBrandDto));
});

exports.getPublicBrandBySlug = asyncHandler(async (req, res) => {
  const brand = await deskConfigService.getPublicBrandBySlug(req.params.slug);
  return sendSuccess(res, mapDeviceBrandDto(brand));
});

exports.createBrand = asyncHandler(async (req, res) => {
  const brand = await deskConfigService.createBrand(req.body, req.admin);
  return sendSuccess(res, mapDeviceBrandDto(brand), 201);
});

exports.updateBrand = asyncHandler(async (req, res) => {
  const brand = await deskConfigService.updateBrand(req.params.id, req.body, req.admin);
  return sendSuccess(res, mapDeviceBrandDto(brand));
});

exports.updateBrandPublicStatus = asyncHandler(async (req, res) => {
  const brand = await deskConfigService.updateBrandPublicStatus(
    req.params.id,
    req.body.publicStatus,
    req.admin,
  );
  return sendSuccess(res, mapDeviceBrandDto(brand));
});
