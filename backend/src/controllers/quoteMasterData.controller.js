const { AUDIT_ACTION_TYPES } = require('../constants');
const asyncHandler = require('../utils/asyncHandler');
const { sendError, sendSuccess } = require('../utils/response');
const masterService = require('../services/quote/quoteMasterData.service');
const templateService = require('../services/quote/quoteFormTemplates.service');
const { auditQuoteAction } = require('../services/quote/quoteDtoHelpers');

const notFound = (res, req, label) => sendError(res, `${label} not found`, 404, req.originalUrl);
const auditMaster = (req, resourceType, resourceId, summary) =>
  auditQuoteAction(req.admin, AUDIT_ACTION_TYPES.QUOTE_MASTER_DATA_MUTATION, resourceType, resourceId, summary);

exports.listUnits = asyncHandler(async (_req, res) => sendSuccess(res, await masterService.listUnits()));
exports.createUnit = asyncHandler(async (req, res) => {
  const item = await masterService.createUnit(req.body);
  await auditMaster(req, 'QuoteMasterUnit', item.id, `Created unit ${item.name}`);
  return sendSuccess(res, item, 201);
});
exports.updateUnit = asyncHandler(async (req, res) => {
  const item = await masterService.updateUnit(req.params.id, req.body);
  if (!item) return notFound(res, req, 'Unit');
  await auditMaster(req, 'QuoteMasterUnit', item.id, `Updated unit ${item.name}`);
  return sendSuccess(res, item);
});
exports.deleteUnit = asyncHandler(async (req, res) => {
  const deleted = await masterService.deleteUnit(req.params.id);
  if (!deleted) return notFound(res, req, 'Unit');
  await auditMaster(req, 'QuoteMasterUnit', deleted.id, `Deleted unit ${deleted.id}`);
  return sendSuccess(res, deleted);
});

exports.listModels = asyncHandler(async (_req, res) => sendSuccess(res, await masterService.listModels()));
exports.createModel = asyncHandler(async (req, res) => {
  const item = await masterService.createModel(req.body);
  await auditMaster(req, 'QuoteMasterModel', item.id, `Created master model ${item.name}`);
  return sendSuccess(res, item, 201);
});
exports.updateModel = asyncHandler(async (req, res) => {
  const item = await masterService.updateModel(req.params.id, req.body);
  if (!item) return notFound(res, req, 'Model');
  await auditMaster(req, 'QuoteMasterModel', item.id, `Updated master model ${item.name}`);
  return sendSuccess(res, item);
});
exports.deleteModel = asyncHandler(async (req, res) => {
  const deleted = await masterService.deleteModel(req.params.id);
  if (!deleted) return notFound(res, req, 'Model');
  await auditMaster(req, 'QuoteMasterModel', deleted.id, `Deleted master model ${deleted.id}`);
  return sendSuccess(res, deleted);
});

exports.listAttributes = asyncHandler(async (_req, res) =>
  sendSuccess(res, await masterService.listAttributes()),
);
exports.createAttribute = asyncHandler(async (req, res) => {
  const item = await masterService.createAttribute(req.body);
  await auditMaster(req, 'QuoteMasterAttribute', item.id, `Created attribute ${item.name}`);
  return sendSuccess(res, item, 201);
});
exports.updateAttribute = asyncHandler(async (req, res) => {
  const item = await masterService.updateAttribute(req.params.id, req.body);
  if (!item) return notFound(res, req, 'Attribute');
  await auditMaster(req, 'QuoteMasterAttribute', item.id, `Updated attribute ${item.name}`);
  return sendSuccess(res, item);
});
exports.deleteAttribute = asyncHandler(async (req, res) => {
  const deleted = await masterService.deleteAttribute(req.params.id);
  if (!deleted) return notFound(res, req, 'Attribute');
  await auditMaster(req, 'QuoteMasterAttribute', deleted.id, `Deleted attribute ${deleted.id}`);
  return sendSuccess(res, deleted);
});

exports.listCategoryAttributes = asyncHandler(async (req, res) => {
  const data = await masterService.listCategoryAttributes(req.params.categoryId);
  return data ? sendSuccess(res, data) : notFound(res, req, 'Quote category');
});
exports.assignCategoryAttributes = asyncHandler(async (req, res) => {
  const data = await masterService.assignCategoryAttributes(req.params.categoryId, req.body.items);
  if (!data) return notFound(res, req, 'Quote category');
  await auditMaster(req, 'QuoteCategory', req.params.categoryId, 'Assigned category attributes');
  return sendSuccess(res, data);
});

exports.listTemplates = asyncHandler(async (_req, res) => sendSuccess(res, await templateService.listTemplates()));
exports.getTemplateById = asyncHandler(async (req, res) => {
  const item = await templateService.getTemplateById(req.params.id);
  return item ? sendSuccess(res, item) : notFound(res, req, 'Form template');
});
exports.createTemplate = asyncHandler(async (req, res) => {
  const item = await templateService.createTemplate(req.body);
  await auditMaster(req, 'QuoteFormTemplate', item.id, `Created form template ${item.name}`);
  return sendSuccess(res, item, 201);
});
exports.updateTemplate = asyncHandler(async (req, res) => {
  const item = await templateService.updateTemplate(req.params.id, req.body);
  if (!item) return notFound(res, req, 'Form template');
  await auditMaster(req, 'QuoteFormTemplate', item.id, `Updated form template ${item.name}`);
  return sendSuccess(res, item);
});
exports.duplicateTemplate = asyncHandler(async (req, res) => {
  const item = await templateService.duplicateTemplate(req.params.id, req.body);
  if (!item) return notFound(res, req, 'Form template');
  await auditMaster(req, 'QuoteFormTemplate', item.id, `Duplicated form template ${item.name}`);
  return sendSuccess(res, item, 201);
});
exports.assignTemplateCategories = asyncHandler(async (req, res) => {
  const item = await templateService.assignTemplateCategories(req.params.id, req.body.categoryIds);
  if (!item) return notFound(res, req, 'Form template');
  await auditMaster(req, 'QuoteFormTemplate', item.id, `Assigned categories to template ${item.name}`);
  return sendSuccess(res, item);
});
exports.deleteTemplate = asyncHandler(async (req, res) => {
  const deleted = await templateService.deleteTemplate(req.params.id);
  if (!deleted) return notFound(res, req, 'Form template');
  await auditMaster(req, 'QuoteFormTemplate', deleted.id, `Deleted form template ${deleted.id}`);
  return sendSuccess(res, deleted);
});

exports.resolveProductForm = asyncHandler(async (req, res) => {
  const q = req.validatedQuery || req.query;
  const rawCats = q.categoryIds;
  const categoryIds = Array.isArray(rawCats)
    ? rawCats.filter(Boolean)
    : typeof rawCats === 'string' && rawCats.trim()
      ? rawCats.split(',').map((s) => s.trim()).filter(Boolean)
      : [];
  const data = await templateService.resolveProductForm({
    categoryIds,
    templateId: q.templateId || null,
  });
  return sendSuccess(res, data);
});
