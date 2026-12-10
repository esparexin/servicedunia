const jobSheetService = require('../services/jobSheet.service');
const approvalService = require('../services/approval.service');
const notificationService = require('../services/notification.service');
const PaymentTransaction = require('../models/paymentTransaction.model');
const { NOTIFICATION_TEMPLATES } = require('../constants');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

exports.listJobSheets = asyncHandler(async (req, res) => {
  const jobSheets = await jobSheetService.listJobSheets(req.query);
  return sendSuccess(res, jobSheets);
});

exports.getJobSheet = asyncHandler(async (req, res) => {
  const jobSheet = await jobSheetService.getAdminJobSheetById(req.params.id);
  const [approvalHistory, notifications, payments] = await Promise.all([
    approvalService.listApprovalHistory(jobSheet._id),
    notificationService.listJobSheetNotifications(jobSheet._id),
    PaymentTransaction.find({ jobSheet: jobSheet._id }).sort({ recordedAt: -1 }),
  ]);
  return sendSuccess(res, {
    ...jobSheet.toObject(),
    approvalHistory,
    notifications,
    payments,
  });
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
    {
      ...result.jobSheet.toObject(),
      customerAccessUrl: result.customerAccessUrl,
      notifications,
    },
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
  return sendSuccess(res, {
    ...result.jobSheet.toObject(),
    customerAccessUrl: result.customerAccessUrl,
  });
});
