const approvalService = require('../services/approval.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

exports.saveDiagnosisAndEstimate = asyncHandler(async (req, res) => {
  const jobSheet = await approvalService.saveDiagnosisAndEstimate(req.params.id, req.body, req.admin?._id);
  return sendSuccess(res, jobSheet);
});

exports.sendApprovalRequest = asyncHandler(async (req, res) => {
  const result = await approvalService.createApprovalRequest(req.params.id, req.admin?._id, { isResend: false });
  return sendSuccess(res, result.jobSheet);
});

exports.resendApprovalRequest = asyncHandler(async (req, res) => {
  const result = await approvalService.createApprovalRequest(req.params.id, req.admin?._id, { isResend: true });
  return sendSuccess(res, result.jobSheet);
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
  return sendSuccess(res, result.publicJobSheet);
});
