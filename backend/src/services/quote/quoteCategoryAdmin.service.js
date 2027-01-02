const { quoteCategoryListResponseSchema, quoteDeleteResponseSchema } = require('@servicedunia/contracts');
const { CONTENT_STATUS, PUBLICATION_ENTITY_TYPES } = require('../../constants');
const QuoteCategory = require('../../models/quoteCategory.model');
const QuoteProduct = require('../../models/quoteProduct.model');
const { escapeRegex } = require('../../utils/pagination');
const { assertCanTransitionStatus, assertCanUpdateContent, resolveCreateStatus } = require('../publication.guard');
const { recordPublicationAudit } = require('../publication.service');
const { triggerFrontendRevalidation } = require('../revalidation.service');
const {
  applySlugUpdateToPayload,
  resolveSlugForCreate,
  syncSlugLockOnStatus,
} = require('../slug.service');
const {
  pickDefinedOptional,
  recordQuoteAuditAndRevalidate,
  toQuoteCategoryDto,
  unsetNullishFields,
} = require('./quoteDto');

async function listAdminCategories(query = {}) {
  const filter = {};
  if (query.status && query.status !== 'all') filter.status = query.status;
  if (query.parentId === null) filter.parentId = null;
  else if (query.parentId) filter.parentId = query.parentId;
  if (query.q) {
    const safe = escapeRegex(query.q.trim());
    filter.$or = [{ name: { $regex: safe, $options: 'i' } }, { slug: { $regex: safe, $options: 'i' } }];
  }
  const limit = Math.min(Number(query.limit) || 50, 100);
  const offset = Math.max(Number(query.offset) || 0, 0);
  const [rows, total] = await Promise.all([
    QuoteCategory.find(filter).sort({ displayOrder: 1, name: 1 }).skip(offset).limit(limit).lean(),
    QuoteCategory.countDocuments(filter),
  ]);
  return quoteCategoryListResponseSchema.parse({
    items: rows.map(toQuoteCategoryDto),
    total,
  });
}

async function assertNoParentCycle(categoryId, nextParentId) {
  if (!nextParentId) return;
  if (String(categoryId) === String(nextParentId)) {
    throw Object.assign(new Error('Category cannot be its own parent'), { status: 400 });
  }
  let cursor = String(nextParentId);
  const visited = new Set([String(categoryId)]);
  while (cursor) {
    if (visited.has(cursor)) {
      throw Object.assign(new Error('Category hierarchy cycle detected'), { status: 400 });
    }
    visited.add(cursor);
    const parent = await QuoteCategory.findById(cursor).select('parentId').lean();
    cursor = parent?.parentId ? String(parent.parentId) : '';
  }
}

async function createCategory(body, actor) {
  const status = resolveCreateStatus(body, actor);
  const slug = await resolveSlugForCreate({
    Model: QuoteCategory,
    sourceText: body.name,
    requestedSlug: body.slug,
    fieldName: 'name',
  });
  if (body.parentId) {
    const parent = await QuoteCategory.findById(body.parentId).select('_id').lean();
    if (!parent) throw Object.assign(new Error('Parent category not found'), { status: 400 });
  }
  const created = await QuoteCategory.create({
    name: body.name.trim(),
    slug,
    parentId: body.parentId ?? null,
    ...pickDefinedOptional(body, ['description', 'imageUrl']),
    displayOrder: body.displayOrder ?? 0,
    status,
    slugLocked: status !== CONTENT_STATUS.DRAFT,
  });
  await recordPublicationAudit({
    entityType: PUBLICATION_ENTITY_TYPES.QUOTE_CATEGORY,
    entityId: created._id,
    entitySlug: created.slug,
    entityTitle: created.name,
    previousStatus: CONTENT_STATUS.DRAFT,
    nextStatus: status,
    actor,
  });
  if (status === CONTENT_STATUS.PUBLISHED) triggerFrontendRevalidation(['/quote', '/sitemap.xml']);
  return toQuoteCategoryDto(created.toObject());
}

async function updateCategory(id, body, actor) {
  const existing = await QuoteCategory.findById(id);
  if (!existing) return null;
  assertCanUpdateContent(existing, body, actor);
  if (body.parentId !== undefined) await assertNoParentCycle(id, body.parentId);
  const prevStatus = existing.status;
  const patch = { ...body };
  unsetNullishFields(existing, patch, ['description', 'imageUrl']);
  await applySlugUpdateToPayload({
    Model: QuoteCategory,
    doc: existing,
    payload: patch,
    sourceField: 'name',
  });
  Object.assign(existing, patch);
  syncSlugLockOnStatus(existing, prevStatus, existing.status);
  await existing.save();
  await recordQuoteAuditAndRevalidate({
    entityType: PUBLICATION_ENTITY_TYPES.QUOTE_CATEGORY,
    existing,
    prevStatus,
    actor,
  });
  return toQuoteCategoryDto(existing.toObject());
}

async function updateCategoryStatus(id, status, actor) {
  const nextStatus = assertCanTransitionStatus(status, actor);
  const existing = await QuoteCategory.findById(id);
  if (!existing) return null;
  const prevStatus = existing.status;
  if (prevStatus !== nextStatus) {
    existing.status = nextStatus;
    syncSlugLockOnStatus(existing, prevStatus, nextStatus);
    await existing.save();
    await recordQuoteAuditAndRevalidate({
      entityType: PUBLICATION_ENTITY_TYPES.QUOTE_CATEGORY,
      existing,
      prevStatus,
      actor,
    });
  }
  return toQuoteCategoryDto(existing.toObject());
}

async function deleteCategory(id) {
  const existing = await QuoteCategory.findById(id).lean();
  if (!existing) return null;
  const inUse = await QuoteProduct.exists({ categoryIds: existing._id, isDeleted: { $in: [false, true] } });
  if (inUse) {
    throw Object.assign(new Error('Category has assigned products and cannot be deleted'), { status: 409 });
  }
  const hasChildren = await QuoteCategory.exists({ parentId: existing._id });
  if (hasChildren) {
    throw Object.assign(new Error('Remove or reassign child categories before deleting'), { status: 409 });
  }
  await QuoteCategory.deleteOne({ _id: existing._id });
  if (existing.status === CONTENT_STATUS.PUBLISHED) triggerFrontendRevalidation(['/quote', '/sitemap.xml']);
  return quoteDeleteResponseSchema.parse({ id: String(existing._id) });
}

module.exports = {
  createCategory,
  deleteCategory,
  listAdminCategories,
  updateCategory,
  updateCategoryStatus,
};
