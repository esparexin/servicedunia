const asyncHandler = require('../utils/asyncHandler');
const { sendError, sendSuccess } = require('../utils/response');
const quoteAdminService = require('../services/quote/quoteAdmin.service');
const { renderQuotationPdf } = require('../services/quote/quotePdf.service');

exports.listQuotations = asyncHandler(async (req, res) => {
  return sendSuccess(res, await quoteAdminService.listAdminQuotations(req.validatedQuery || req.query));
});

exports.getMetrics = asyncHandler(async (_req, res) => {
  return sendSuccess(res, await quoteAdminService.getQuotationMetrics());
});

exports.getQuotationById = asyncHandler(async (req, res) => {
  const item = await quoteAdminService.getAdminQuotationById(req.params.id);
  if (!item) return sendError(res, 'Quotation not found', 404, req.originalUrl);
  return sendSuccess(res, item);
});

exports.updateQuotationStatus = asyncHandler(async (req, res) => {
  const item = await quoteAdminService.updateQuotationStatus(req.params.id, req.body.status, req.admin);
  if (!item) return sendError(res, 'Quotation not found', 404, req.originalUrl);
  return sendSuccess(res, item);
});

exports.resolveQuotationItems = asyncHandler(async (req, res) => {
  const item = await quoteAdminService.resolveQuotationItems(req.params.id, req.body, req.admin);
  if (!item) return sendError(res, 'Quotation not found', 404, req.originalUrl);
  return sendSuccess(res, item);
});

exports.downloadQuotationPdf = asyncHandler(async (req, res) => {
  const detail = await quoteAdminService.getAdminQuotationById(req.params.id);
  if (!detail) return sendError(res, 'Quotation not found', 404, req.originalUrl);
  const pdf = renderQuotationPdf(detail);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${detail.referenceNumber}.pdf"`);
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).send(pdf);
});
