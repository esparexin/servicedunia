const lifecycleService = require('../services/lifecycle.service');
const notificationService = require('../services/notification.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

exports.updateLifecycle = asyncHandler(async (req, res) => {
  const jobSheet = await lifecycleService.updateLifecycleStatus(req.params.id, req.body);
  return sendSuccess(res, jobSheet);
});

exports.returnDevice = asyncHandler(async (req, res) => {
  const jobSheet = await lifecycleService.returnDeviceWithoutRepair(req.params.id, req.body);
  return sendSuccess(res, jobSheet);
});

exports.retryNotification = asyncHandler(async (req, res) => {
  await notificationService.retryNotification(req.params.id, req.params.logId);
  return sendSuccess(res, { retried: true });
});
