const asyncHandler = require('../utils/asyncHandler');
const { sendError, sendSuccess } = require('../utils/response');
const masterService = require('../services/quote/quoteMasterData.service');
const templateService = require('../services/quote/quoteFormTemplates.service');

const notFound = (res, req, label) => sendError(res, `${label} not found`, 404, req.originalUrl);

exports.listUnits = asyncHandler(async (_req, res) => sendSuccess(res, { items: await masterService.listUnits() }));
exports.createUnit = asyncHandler(async (req, res) => sendSuccess(res, await masterService.createUnit(req.body), 201));
exports.updateUnit = asyncHandler(async (req, res) => {
  const item = await masterService.updateUnit(req.params.id, req.body);
  return item ? sendSuccess(res, item) : notFound(res, req, 'Unit');
});
exports.deleteUnit = asyncHandler(async (req, res) => {
  const deleted = await masterService.deleteUnit(req.params.id);
  return deleted ? sendSuccess(res, deleted) : notFound(res, req, 'Unit');
});

exports.listModels = asyncHandler(async (_req, res) => sendSuccess(res, { items: await masterService.listModels() }));
exports.createModel = asyncHandler(async (req, res) => sendSuccess(res, await masterService.createModel(req.body), 201));
exports.updateModel = asyncHandler(async (req, res) => {
  const item = await masterService.updateModel(req.params.id, req.body);
  return item ? sendSuccess(res, item) : notFound(res, req, 'Model');
});
exports.deleteModel = asyncHandler(async (req, res) => {
  const deleted = await masterService.deleteModel(req.params.id);
  return deleted ? sendSuccess(res, deleted) : notFound(res, req, 'Model');
});

exports.listAttributes = asyncHandler(async (_req, res) =>
  sendSuccess(res, { items: await masterService.listAttributes() }),
);
exports.createAttribute = asyncHandler(async (req, res) =>
  sendSuccess(res, await masterService.createAttribute(req.body), 201),
);
exports.updateAttribute = asyncHandler(async (req, res) => {
  const item = await masterService.updateAttribute(req.params.id, req.body);
  return item ? sendSuccess(res, item) : notFound(res, req, 'Attribute');
});
exports.deleteAttribute = asyncHandler(async (req, res) => {
  const deleted = await masterService.deleteAttribute(req.params.id);
  return deleted ? sendSuccess(res, deleted) : notFound(res, req, 'Attribute');
});

exports.listCategoryAttributes = asyncHandler(async (req, res) => {
  const items = await masterService.listCategoryAttributes(req.params.categoryId);
  return items ? sendSuccess(res, { items }) : notFound(res, req, 'Quote category');
});
exports.assignCategoryAttributes = asyncHandler(async (req, res) => {
  const items = await masterService.assignCategoryAttributes(req.params.categoryId, req.body.items);
  return items ? sendSuccess(res, { items }) : notFound(res, req, 'Quote category');
});

exports.listTemplates = asyncHandler(async (_req, res) => sendSuccess(res, await templateService.listTemplates()));
exports.getTemplateById = asyncHandler(async (req, res) => {
  const item = await templateService.getTemplateById(req.params.id);
  return item ? sendSuccess(res, item) : notFound(res, req, 'Form template');
});
exports.createTemplate = asyncHandler(async (req, res) =>
  sendSuccess(res, await templateService.createTemplate(req.body), 201),
);
exports.updateTemplate = asyncHandler(async (req, res) => {
  const item = await templateService.updateTemplate(req.params.id, req.body);
  return item ? sendSuccess(res, item) : notFound(res, req, 'Form template');
});
exports.duplicateTemplate = asyncHandler(async (req, res) => {
  const item = await templateService.duplicateTemplate(req.params.id, req.body);
  return item ? sendSuccess(res, item, 201) : notFound(res, req, 'Form template');
});
exports.assignTemplateCategories = asyncHandler(async (req, res) => {
  const item = await templateService.assignTemplateCategories(req.params.id, req.body.categoryIds);
  return item ? sendSuccess(res, item) : notFound(res, req, 'Form template');
});
exports.deleteTemplate = asyncHandler(async (req, res) => {
  const deleted = await templateService.deleteTemplate(req.params.id);
  return deleted ? sendSuccess(res, deleted) : notFound(res, req, 'Form template');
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
