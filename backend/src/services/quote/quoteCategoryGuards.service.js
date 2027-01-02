const mongoose = require('mongoose');
const { filterReachablePublishedCategories } = require('@servicedunia/contracts');
const { CONTENT_STATUS } = require('../../constants');
const QuoteCategory = require('../../models/quoteCategory.model');
const QuoteFormTemplate = require('../../models/quoteFormTemplate.model');
const QuoteMasterModel = require('../../models/quoteMasterModel.model');
const QuoteProduct = require('../../models/quoteProduct.model');

function isQueryable(Model, method = 'exists') {
  return (
    typeof Model?.[method] === 'function' &&
    (mongoose.connection?.readyState === 1 || Object.prototype.hasOwnProperty.call(Model, method))
  );
}

async function leanById(id, fields) {
  const q = QuoteCategory.findById(id);
  return q && typeof q.select === 'function' ? q.select(fields).lean() : q;
}

async function assertNoParentCycle(categoryId, nextParentId) {
  if (!nextParentId) return;
  if (String(categoryId) === String(nextParentId)) {
    throw Object.assign(new Error('Category cannot be its own parent'), { status: 400 });
  }
  let cursor = String(nextParentId);
  const visited = new Set([String(categoryId)]);
  let firstHop = true;
  while (cursor) {
    if (visited.has(cursor)) {
      throw Object.assign(new Error('Category hierarchy cycle detected'), { status: 400 });
    }
    visited.add(cursor);
    const parent = await leanById(cursor, 'parentId status');
    if (firstHop && !parent) {
      throw Object.assign(new Error('Parent category not found'), { status: 400 });
    }
    firstHop = false;
    cursor = parent?.parentId ? String(parent.parentId) : '';
  }
}

async function assertParentAllowsPublication(parentId, nextStatus) {
  if (!parentId || nextStatus !== CONTENT_STATUS.PUBLISHED) return;
  const parent = await leanById(parentId, 'name status');
  if (!parent) throw Object.assign(new Error('Parent category not found'), { status: 400 });
  if (parent.status !== CONTENT_STATUS.PUBLISHED) {
    throw Object.assign(
      new Error(`Publish parent category "${parent.name}" before publishing a child category`),
      { status: 409 },
    );
  }
}

async function assertNoStrandedPublishedProducts(categoryId, nextStatus, nextParentId) {
  const allCats = await QuoteCategory.find().select('_id parentId status').lean();
  const prevReachable = new Set(
    filterReachablePublishedCategories(
      allCats.filter((c) => c.status === CONTENT_STATUS.PUBLISHED).map((c) => ({ id: String(c._id), parentId: c.parentId ? String(c.parentId) : null })),
    ).map((c) => c.id),
  );
  const nextReachable = new Set(
    filterReachablePublishedCategories(
      allCats
        .map((c) =>
          String(c._id) === String(categoryId)
            ? { ...c, status: nextStatus, parentId: nextParentId !== undefined ? nextParentId : c.parentId }
            : c,
        )
        .filter((c) => c.status === CONTENT_STATUS.PUBLISHED)
        .map((c) => ({ id: String(c._id), parentId: c.parentId ? String(c.parentId) : null })),
    ).map((c) => c.id),
  );
  const lostIds = [...prevReachable].filter((id) => !nextReachable.has(id));
  if (lostIds.length === 0) return;
  const affected = await QuoteProduct.find({
    status: CONTENT_STATUS.PUBLISHED,
    categoryIds: { $in: lostIds },
  }).select('name categoryIds').lean();
  const stranded = affected.filter((p) => !(p.categoryIds || []).some((cid) => nextReachable.has(String(cid))));
  if (stranded.length > 0) {
    const sample = stranded.slice(0, 3).map((p) => `"${p.name}"`).join(', ');
    throw Object.assign(
      new Error(`Cannot change category status or parent while published product(s) (${sample}) rely on it as their only published category.`),
      { status: 409 },
    );
  }
}

async function assertCategorySafeToDelete(categoryId) {
  const inUse = await QuoteProduct.exists({ categoryIds: categoryId, isDeleted: { $in: [false, true] } });
  if (inUse) {
    throw Object.assign(new Error('Category has assigned products and cannot be deleted'), { status: 409 });
  }
  const hasChildren = await QuoteCategory.exists({ parentId: categoryId });
  if (hasChildren) {
    throw Object.assign(new Error('Remove or reassign child categories before deleting'), { status: 409 });
  }
  if (isQueryable(QuoteFormTemplate, 'exists')) {
    const tplRef = await QuoteFormTemplate.exists({ assignedCategoryIds: categoryId });
    if (tplRef) {
      throw Object.assign(new Error('Remove category assignment from Specification Templates before deleting'), { status: 409 });
    }
  }
  if (isQueryable(QuoteMasterModel, 'exists')) {
    const modelRef = await QuoteMasterModel.exists({ categoryId });
    if (modelRef) {
      throw Object.assign(new Error('Reassign or delete Master Models linked to this category before deleting'), { status: 409 });
    }
  }
}

module.exports = {
  assertCategorySafeToDelete,
  assertNoParentCycle,
  assertNoStrandedPublishedProducts,
  assertParentAllowsPublication,
  isQueryable,
};
