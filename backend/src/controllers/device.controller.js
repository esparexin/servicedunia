const { deviceDtoSchema } = require('@servicedunia/contracts');
const deviceService = require('../services/device.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { mapDeviceDto, mapOpsPaginatedDto } = require('../mappers/operations.mapper');

exports.listDevices = asyncHandler(async (req, res) => {
  if (req.query.page !== undefined || req.query.limit !== undefined) {
    const result = await deviceService.listDevicesPaginated(req.query);
    return sendSuccess(res, mapOpsPaginatedDto(result, deviceDtoSchema, mapDeviceDto));
  }
  const devices = await deviceService.listDevices(req.query.customerId);
  return sendSuccess(res, devices.map(mapDeviceDto));
});

exports.createDevice = asyncHandler(async (req, res) => {
  const device = await deviceService.createDevice(req.body);
  return sendSuccess(res, mapDeviceDto(device), 201);
});
