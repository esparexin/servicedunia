const asyncHandler = require('../utils/asyncHandler');
const { sendError, sendSuccess } = require('../utils/response');
const ruleService = require('../services/quote/quoteCompatibilityRules.service');

exports.listPublicRules = asyncHandler(async (_req, res) => {
  const data = await ruleService.listPublicRules();
  res.setHeader('Cache-Control', 'no-store');
  return sendSuccess(res, data);
});

exports.listAdminRules = asyncHandler(async (req, res) => {
  const data = await ruleService.listAdminRules(req.validatedQuery || req.query);
  return sendSuccess(res, data);
});

exports.createRule = asyncHandler(async (req, res) => {
  const created = await ruleService.createRule(req.body, req.admin);
  return sendSuccess(res, created, 201);
});

exports.updateRule = asyncHandler(async (req, res) => {
  const updated = await ruleService.updateRule(req.params.id, req.body, req.admin);
  if (!updated) return sendError(res, 'Compatibility rule not found', 404, req.originalUrl);
  return sendSuccess(res, updated);
});

exports.updateRuleStatus = asyncHandler(async (req, res) => {
  const updated = await ruleService.updateRuleStatus(req.params.id, req.body.status, req.admin);
  if (!updated) return sendError(res, 'Compatibility rule not found', 404, req.originalUrl);
  return sendSuccess(res, updated);
});

exports.deleteRule = asyncHandler(async (req, res) => {
  const deleted = await ruleService.deleteRule(req.params.id);
  if (!deleted) return sendError(res, 'Compatibility rule not found', 404, req.originalUrl);
  return sendSuccess(res, deleted);
});
