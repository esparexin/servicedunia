const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const auditService = require('../services/audit.service');

exports.listAuditLogs = asyncHandler(async (req, res) => {
  const result = await auditService.listAuditLogs(req.validatedQuery || req.query);
  return sendSuccess(res, result);
});
