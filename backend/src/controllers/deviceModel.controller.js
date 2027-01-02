const { deviceModelDtoSchema } = require('@servicedunia/contracts');
const deviceModelService = require('../services/deviceModel.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { mapDeviceModelDto, mapPaginatedDto } = require('../mappers/content.mapper');

exports.getPublicModels = asyncHandler(async (req, res) => {
  const result = await deviceModelService.listPublicModels(req.query);
  return sendSuccess(res, mapPaginatedDto(result, deviceModelDtoSchema, mapDeviceModelDto));
});

exports.getAdminModels = asyncHandler(async (req, res) => {
  const result = await deviceModelService.listAdminModels(req.query);
  return sendSuccess(res, mapPaginatedDto(result, deviceModelDtoSchema, mapDeviceModelDto));
});

exports.createModel = asyncHandler(async (req, res) => {
  const created = await deviceModelService.createModel(req.body, req.admin);
  return sendSuccess(res, mapDeviceModelDto(created), 201);
});

exports.updateModel = asyncHandler(async (req, res) => {
  const updated = await deviceModelService.updateModel(req.params.id, req.body, req.admin);
  return sendSuccess(res, mapDeviceModelDto(updated));
});

exports.updateModelStatus = asyncHandler(async (req, res) => {
  const updated = await deviceModelService.updateModelStatus(req.params.id, req.body.status, req.admin);
  return sendSuccess(res, mapDeviceModelDto(updated));
});

exports.deleteModel = asyncHandler(async (req, res) => {
  await deviceModelService.deleteModel(req.params.id, req.admin);
  return sendSuccess(res, { message: 'Device model deleted' });
});
