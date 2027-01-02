const lifecycleService = require('../services/lifecycle.service');
const notificationService = require('../services/notification.service');
const { NOTIFICATION_TEMPLATES } = require('../constants');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { mapAdminJobSheetDto } = require('../mappers/operations.mapper');

exports.updateLifecycle = asyncHandler(async (req, res) => {
  const jobSheet = await lifecycleService.updateLifecycleStatus(req.params.id, req.body);
  return sendSuccess(res, mapAdminJobSheetDto(jobSheet, {}, req.admin));
});

exports.returnDevice = asyncHandler(async (req, res) => {
  const jobSheet = await lifecycleService.returnDeviceWithoutRepair(req.params.id, req.body);
  return sendSuccess(res, mapAdminJobSheetDto(jobSheet, {}, req.admin));
});

exports.retryNotification = asyncHandler(async (req, res) => {
  await notificationService.retryNotification(req.params.id, req.params.logId);
  return sendSuccess(res, { retried: true });
});

exports.saveWarranty = asyncHandler(async (req, res) => {
  const jobSheet = await lifecycleService.saveWarranty(req.params.id, req.body);
  return sendSuccess(res, mapAdminJobSheetDto(jobSheet, {}, req.admin));
});

exports.deliverJobSheet = asyncHandler(async (req, res) => {
  const jobSheet = await lifecycleService.deliverAndCloseJobSheet(req.params.id, req.body);
  return sendSuccess(res, mapAdminJobSheetDto(jobSheet, {}, req.admin));
});

exports.createRepeatJobSheet = asyncHandler(async (req, res) => {
  const result = await lifecycleService.createRepeatJobSheet(req.params.id, req.body, req.admin?._id);
  await notificationService.dispatchNotification({
    jobSheet: result.jobSheet,
    customer: result.jobSheet.customer,
    templateKey: NOTIFICATION_TEMPLATES.JOB_SHEET_CONFIRMATION,
    viewUrl: result.customerAccessUrl,
  });
  const notifications = await notificationService.listJobSheetNotifications(result.jobSheet._id);
  return sendSuccess(
    res,
    mapAdminJobSheetDto(result.jobSheet, { customerAccessUrl: result.customerAccessUrl, notifications }, req.admin),
    201,
  );
});
