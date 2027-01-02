const mongoose = require('mongoose');
const {
  CONTENT_STATUS,
  cleanSpecificationsForSave,
  collectDescendantCategoryIds,
  validateSpecificationsAgainstFields,
} = require('@servicedunia/contracts');
const QuoteCategory = require('../../models/quoteCategory.model');
const QuoteFormTemplate = require('../../models/quoteFormTemplate.model');
const QuoteProduct = require('../../models/quoteProduct.model');

function isQueryable(Model, method = 'find') {
  return (
    typeof Model?.[method] === 'function' &&
    (mongoose.connection?.readyState === 1 || Object.prototype.hasOwnProperty.call(Model, method))
  );
}

/** Validates specs safely while distinguishing live template evolution from explicit spec/publication edits. */
async function resolveSpecsForProductUpdate({
  resolveFormFn,
  categoryIds,
  templateId,
  specifications,
  nextStatus,
  enforceRequired,
}) {
  const resolved = await resolveFormFn({
    categoryIds: (categoryIds || []).map((id) => String(id)),
    templateId: templateId ? String(templateId) : null,
  });
  const fields = resolved.fields || [];
  const merged = { ...(resolved.resolvedSpecDefaults || {}), ...(specifications || {}) };
  const cleaned = cleanSpecificationsForSave(merged, fields);
  const strictErr = validateSpecificationsAgainstFields(fields, cleaned, {
    enforceRequired: nextStatus === CONTENT_STATUS.PUBLISHED,
  });
  if (enforceRequired) {
    if (strictErr) throw Object.assign(new Error(strictErr), { status: 400 });
    return { cleaned, specReviewRequired: false };
  }
  const typeErr = validateSpecificationsAgainstFields(fields, cleaned, { enforceRequired: false });
  if (typeErr) throw Object.assign(new Error(typeErr), { status: 400 });
  return { cleaned, specReviewRequired: Boolean(strictErr) };
}

/** Flags active QuoteProducts whose specs fail updated template/category rules without mutating specs. */
async function flagProductsRequiringSpecReview({ categoryIds = [], templateId = null, resolveFormFn } = {}) {
  if (!resolveFormFn || !isQueryable(QuoteProduct, 'find') || !isQueryable(QuoteCategory, 'find')) {
    return { reviewed: 0, flagged: 0 };
  }
  const allCats = await QuoteCategory.find().select('_id parentId').lean();
  const catNodes = allCats.map((c) => ({ id: String(c._id), parentId: c.parentId ? String(c.parentId) : null }));
  const branchCatIds = new Set();
  for (const cid of categoryIds) {
    for (const id of collectDescendantCategoryIds(String(cid), catNodes)) branchCatIds.add(id);
  }
  const orClauses = [];
  if (templateId) orClauses.push({ templateId });
  if (branchCatIds.size > 0) orClauses.push({ categoryIds: { $in: Array.from(branchCatIds) } });
  if (orClauses.length === 0) return { reviewed: 0, flagged: 0 };

  const products = await QuoteProduct.find({ $or: orClauses })
    .select('_id categoryIds templateId specifications status specReviewRequired')
    .lean();
  const toFlag = [];
  const toClear = [];
  for (const prod of products) {
    const { fields } = await resolveFormFn({
      categoryIds: (prod.categoryIds || []).map(String),
      templateId: prod.templateId ? String(prod.templateId) : null,
    });
    const err = validateSpecificationsAgainstFields(fields, prod.specifications || {}, {
      enforceRequired: prod.status === CONTENT_STATUS.PUBLISHED,
    });
    if (err && !prod.specReviewRequired) toFlag.push(prod._id);
    else if (!err && prod.specReviewRequired) toClear.push(prod._id);
  }
  if (toFlag.length > 0 && isQueryable(QuoteProduct, 'updateMany')) {
    await QuoteProduct.updateMany({ _id: { $in: toFlag } }, { $set: { specReviewRequired: true } });
  }
  if (toClear.length > 0 && isQueryable(QuoteProduct, 'updateMany')) {
    await QuoteProduct.updateMany({ _id: { $in: toClear } }, { $set: { specReviewRequired: false } });
  }
  return { reviewed: products.length, flagged: toFlag.length };
}

/** Propagates an attribute definition change across all referencing templates and categories. */
async function flagProductsByAttributeChange(attributeId, resolveFormFn) {
  if (!attributeId || !resolveFormFn) return { reviewed: 0, flagged: 0 };
  if (!isQueryable(QuoteFormTemplate, 'find') || !isQueryable(QuoteCategory, 'find')) {
    return { reviewed: 0, flagged: 0 };
  }
  const [templates, categories] = await Promise.all([
    QuoteFormTemplate.find({ 'fields.attributeId': attributeId }).select('_id assignedCategoryIds').lean(),
    QuoteCategory.find({ 'attributes.attributeId': attributeId }).select('_id').lean(),
  ]);
  const catIds = new Set(categories.map((c) => String(c._id)));
  let reviewed = 0;
  let flagged = 0;
  for (const tpl of templates) {
    const tplCats = (tpl.assignedCategoryIds || []).map(String);
    tplCats.forEach((id) => catIds.add(id));
    const res = await flagProductsRequiringSpecReview({ templateId: tpl._id, resolveFormFn });
    reviewed += res.reviewed;
    flagged += res.flagged;
  }
  if (catIds.size > 0) {
    const res = await flagProductsRequiringSpecReview({ categoryIds: Array.from(catIds), resolveFormFn });
    reviewed += res.reviewed;
    flagged += res.flagged;
  }
  return { reviewed, flagged };
}

module.exports = {
  flagProductsByAttributeChange,
  flagProductsRequiringSpecReview,
  resolveSpecsForProductUpdate,
};
