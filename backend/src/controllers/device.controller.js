const deviceService = require('../services/device.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

exports.listDevices = asyncHandler(async (req, res) => {
  if (req.query.page !== undefined || req.query.limit !== undefined) {
    const result = await deviceService.listDevicesPaginated(req.query);
    return sendSuccess(res, result);
  }
  const devices = await deviceService.listDevices(req.query.customerId);
  return sendSuccess(res, devices);
});

exports.createDevice = asyncHandler(async (req, res) => {
  const device = await deviceService.createDevice(req.body);
  return sendSuccess(res, device, 201);
});
