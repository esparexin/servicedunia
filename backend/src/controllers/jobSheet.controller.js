const { adminJobSheetDtoSchema } = require('@servicedunia/contracts');
const jobSheetService = require('../services/jobSheet.service');
const approvalService = require('../services/approval.service');
const notificationService = require('../services/notification.service');
const PaymentTransaction = require('../models/paymentTransaction.model');
const { NOTIFICATION_TEMPLATES } = require('../constants');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { mapAdminJobSheetDto, mapOpsPaginatedDto } = require('../mappers/operations.mapper');

exports.listJobSheets = asyncHandler(async (req, res) => {
  const result = await jobSheetService.listJobSheets(req.query);
  return sendSuccess(
    res,
    mapOpsPaginatedDto(result, adminJobSheetDtoSchema, (doc) => mapAdminJobSheetDto(doc, {}, req.admin)),
  );
});

exports.getJobSheet = asyncHandler(async (req, res) => {
  const jobSheet = await jobSheetService.getAdminJobSheetById(req.params.id);
  const [approvalHistory, notifications, payments] = await Promise.all([
    approvalService.listApprovalHistory(jobSheet._id),
    notificationService.listJobSheetNotifications(jobSheet._id),
    PaymentTransaction.find({ jobSheet: jobSheet._id }).sort({ recordedAt: -1 }),
  ]);
  return sendSuccess(res, mapAdminJobSheetDto(jobSheet, { approvalHistory, notifications, payments }, req.admin));
});

exports.createJobSheet = asyncHandler(async (req, res) => {
  const result = await jobSheetService.createJobSheet(req.body, req.admin?._id);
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

exports.reissueAccessLink = asyncHandler(async (req, res) => {
  const result = await jobSheetService.reissueAccessLink(req.params.id);
  await notificationService.dispatchNotification({
    jobSheet: result.jobSheet,
    customer: result.jobSheet.customer,
    templateKey: NOTIFICATION_TEMPLATES.JOB_SHEET_CONFIRMATION,
    viewUrl: result.customerAccessUrl,
  });
  return sendSuccess(
    res,
    mapAdminJobSheetDto(result.jobSheet, { customerAccessUrl: result.customerAccessUrl }, req.admin),
  );
});
