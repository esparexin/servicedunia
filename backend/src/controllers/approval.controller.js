const approvalService = require('../services/approval.service');
const notificationService = require('../services/notification.service');
const { APPROVAL_DECISIONS, NOTIFICATION_TEMPLATES } = require('../constants');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { mapAdminJobSheetDto } = require('../mappers/operations.mapper');

async function dispatchApprovalEmail(result) {
  const baseViewUrl = `${result.publicOrigin}/jobsheet/${result.viewLinkToken}`;
  const isRevised = (result.jobSheet.currentEstimateVersion || 1) > 1;
  await notificationService.dispatchNotification({
    jobSheet: result.jobSheet,
    customer: result.jobSheet.customer,
    approvalRequestId: result.approvalRequest._id,
    templateKey: isRevised
      ? NOTIFICATION_TEMPLATES.REVISED_ESTIMATE_REQUEST
      : NOTIFICATION_TEMPLATES.REPAIR_APPROVAL_REQUEST,
    viewUrl: baseViewUrl,
    approveUrl: `${baseViewUrl}?decision=approve&token=${encodeURIComponent(result.approveToken)}`,
    rejectUrl: `${baseViewUrl}?decision=reject&token=${encodeURIComponent(result.rejectToken)}`,
  });
}

exports.saveDiagnosisAndEstimate = asyncHandler(async (req, res) => {
  const jobSheet = await approvalService.saveDiagnosisAndEstimate(req.params.id, req.body, req.admin?._id);
  return sendSuccess(res, mapAdminJobSheetDto(jobSheet, {}, req.admin));
});

exports.sendApprovalRequest = asyncHandler(async (req, res) => {
  const result = await approvalService.createApprovalRequest(req.params.id, req.admin?._id, { isResend: false });
  await dispatchApprovalEmail(result);
  return sendSuccess(res, mapAdminJobSheetDto(result.jobSheet, {}, req.admin));
});

exports.resendApprovalRequest = asyncHandler(async (req, res) => {
  const result = await approvalService.createApprovalRequest(req.params.id, req.admin?._id, { isResend: true });
  await dispatchApprovalEmail(result);
  return sendSuccess(res, mapAdminJobSheetDto(result.jobSheet, {}, req.admin));
});

exports.getPublicJobSheet = asyncHandler(async (req, res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.set('Pragma', 'no-cache');
  res.set('Referrer-Policy', 'no-referrer');
  res.set('X-Robots-Tag', 'noindex, nofollow');
  const jobSheet = await approvalService.getPublicJobSheetByToken(req.params.token);
  return sendSuccess(res, jobSheet);
});

exports.confirmPublicApprovalDecision = asyncHandler(async (req, res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.set('Referrer-Policy', 'no-referrer');
  const result = await approvalService.confirmApprovalDecision(req.params.token, req.body);

  const Customer = require('../models/customer.model');
  const customer = await Customer.findById(result.jobSheet.customer?._id || result.jobSheet.customer);
  if (customer) {
    const decision = result.approvalRequest.decision;
    await notificationService.dispatchNotification({
      jobSheet: result.jobSheet,
      customer,
      approvalRequestId: result.approvalRequest._id,
      templateKey:
        decision === APPROVAL_DECISIONS.APPROVED
          ? NOTIFICATION_TEMPLATES.APPROVAL_CONFIRMATION
          : NOTIFICATION_TEMPLATES.REJECTION_CONFIRMATION,
    });
  }

  return sendSuccess(res, result.publicJobSheet);
});
