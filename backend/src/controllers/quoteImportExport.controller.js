const { quoteImportModeSchema } = require('@servicedunia/contracts');
const DeviceBrand = require('../models/deviceBrand.model');
const asyncHandler = require('../utils/asyncHandler');
const { sendError, sendSuccess } = require('../utils/response');
const csvService = require('../services/quote/quoteCsv.service');
const { getPublishedCategoryContext } = require('../services/quote/quoteCatalogueFilters');
const previewService = require('../services/quote/quoteImportPreview.service');
const commitService = require('../services/quote/quoteImportCommit.service');

exports.downloadTemplate = asyncHandler(async (_req, res) => {
  const [{ categories }, brand] = await Promise.all([
    getPublishedCategoryContext(),
    DeviceBrand.findOne({ isDeleted: { $ne: true } }).sort({ sortOrder: 1, name: 1 }).select('name').lean(),
  ]);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="servicedunia-quote-import-template.csv"');
  return res.status(200).send(
    csvService.getImportTemplateCsv({
      categoryName: categories[0]?.name || '',
      brandName: brand?.name || '',
    }),
  );
});

exports.exportProducts = asyncHandler(async (req, res) => {
  const q = req.validatedQuery || req.query;
  const csv = await csvService.exportProductsToCsv({
    ...q,
    includePricing: String(q.includePricing ?? 'true') !== 'false',
  });
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="servicedunia-quote-products.csv"');
  return res.status(200).send(csv);
});

exports.previewImport = asyncHandler(async (req, res) => {
  const rawMode = req.body?.mode || req.query?.mode || 'create_only';
  const modeResult = quoteImportModeSchema.safeParse(rawMode);
  if (!modeResult.success) {
    return sendError(res, 'Invalid import mode (use create_only or update_existing)', 400, req.originalUrl);
  }
  const csvContent = req.file ? req.file.buffer.toString('utf8') : req.body?.csvContent;
  if (!csvContent || !String(csvContent).trim()) {
    return sendError(res, 'CSV file or csvContent is required', 400, req.originalUrl);
  }
  const data = await previewService.previewProductImport({
    csvContent,
    mode: modeResult.data,
    fileName: req.file?.originalname || req.body?.fileName || 'import.csv',
    actor: req.admin,
    idempotencyKey: req.body?.idempotencyKey || req.get('x-idempotency-key') || null,
  });
  return sendSuccess(res, data, 201);
});

exports.confirmImport = asyncHandler(async (req, res) => {
  const data = await commitService.confirmProductImport(req.params.batchId, req.admin);
  if (!data) return sendError(res, 'Import batch not found', 404, req.originalUrl);
  return sendSuccess(res, data);
});

exports.listBatches = asyncHandler(async (req, res) => {
  return sendSuccess(res, await commitService.listImportBatches(req.query));
});

exports.getBatchById = asyncHandler(async (req, res) => {
  const batch = await commitService.getImportBatchDetail(req.params.batchId);
  if (!batch) return sendError(res, 'Import batch not found', 404, req.originalUrl);
  return sendSuccess(res, batch);
});

exports.exportBatchErrors = asyncHandler(async (req, res) => {
  const csv = await commitService.exportBatchErrorsCsv(req.params.batchId);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="import-errors-${req.params.batchId}.csv"`);
  return res.status(200).send(csv);
});
