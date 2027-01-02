const {
  quoteCategoryListResponseSchema,
  quoteDeleteResponseSchema,
} = require('@servicedunia/contracts');
const { CONTENT_STATUS, PUBLICATION_ENTITY_TYPES } = require('../../constants');
const QuoteCategory = require('../../models/quoteCategory.model');
const QuoteProduct = require('../../models/quoteProduct.model');
const mediaLifecycle = require('../mediaLifecycle.service');
const pubGuard = require('../publication.guard');
const { recordPublicationAudit } = require('../publication.service');
const { triggerFrontendRevalidation } = require('../revalidation.service');
const slugSvc = require('../slug.service');
const {
  assertCategorySafeToDelete,
  assertNoParentCycle,
  assertNoStrandedPublishedProducts,
  assertParentAllowsPublication,
  isQueryable,
} = require('./quoteCategoryGuards.service');
const {
  listPagedNamedQuoteDocs,
  pickDefinedOptional,
  recordQuoteAuditAndRevalidate,
  toQuoteCategoryDto,
  unsetNullishFields,
} = require('./quoteDto');

async function loadCategoryProductCounts(categoryIds) {
  if (!categoryIds.length || !isQueryable(QuoteProduct, 'aggregate')) return new Map();
  const rows = await QuoteProduct.aggregate([
    { $match: { isDeleted: { $ne: true }, categoryIds: { $in: categoryIds } } },
    { $unwind: '$categoryIds' },
    { $match: { categoryIds: { $in: categoryIds } } },
    { $group: { _id: '$categoryIds', count: { $sum: 1 } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), Number(r.count) || 0]));
}

async function listAdminCategories(query = {}) {
  const extraFilter = {};
  if (query.parentId === null) extraFilter.parentId = null;
  else if (query.parentId) extraFilter.parentId = query.parentId;
  const { rows, total } = await listPagedNamedQuoteDocs({
    Model: QuoteCategory,
    extraFilter,
    sort: { displayOrder: 1, name: 1 },
    query,
  });
  const counts = await loadCategoryProductCounts(rows.map((r) => r._id));
  return quoteCategoryListResponseSchema.parse({
    items: rows.map((r) => toQuoteCategoryDto({ ...r, productCount: counts.get(String(r._id)) ?? 0 })),
    total,
  });
}

async function createCategory(body, actor) {
  const status = pubGuard.resolveCreateStatus(body, actor);
  await assertParentAllowsPublication(body.parentId, status);
  if (body.parentId && status !== CONTENT_STATUS.PUBLISHED) {
    const parent = await QuoteCategory.findById(body.parentId).select('_id').lean();
    if (!parent) throw Object.assign(new Error('Parent category not found'), { status: 400 });
  }
  const slug = await slugSvc.resolveSlugForCreate({
    Model: QuoteCategory,
    sourceText: body.name,
    requestedSlug: body.slug,
    fieldName: 'name',
  });
  const created = await QuoteCategory.create({
    name: body.name.trim(),
    slug,
    parentId: body.parentId ?? null,
    ...pickDefinedOptional(body, ['description', 'imageUrl', 'imageAlt', 'specDefaults']),
    ...(body.inheritParentAttributes !== undefined ? { inheritParentAttributes: body.inheritParentAttributes } : {}),
    displayOrder: body.displayOrder ?? 0,
    status,
    slugLocked: status !== CONTENT_STATUS.DRAFT,
  });
  if (created.imageUrl) await mediaLifecycle.markMediaSaved([created.imageUrl]);
  await recordPublicationAudit({
    entityType: PUBLICATION_ENTITY_TYPES.QUOTE_CATEGORY,
    entityId: created._id,
    entitySlug: created.slug,
    entityTitle: created.name,
    previousStatus: CONTENT_STATUS.DRAFT,
    nextStatus: status,
    actor,
  });
  if (status === CONTENT_STATUS.PUBLISHED) {
    triggerFrontendRevalidation(['/quote', `/quote/category/${created.slug}`, '/sitemap.xml']);
  }
  return toQuoteCategoryDto(created.toObject());
}

async function updateCategory(id, body, actor) {
  const existing = await QuoteCategory.findById(id);
  if (!existing) return null;
  pubGuard.assertCanUpdateContent(existing, body, actor);
  if (body.parentId !== undefined) await assertNoParentCycle(id, body.parentId);
  const prevStatus = existing.status;
  const prevImageUrl = existing.imageUrl;
  const nextStatus = body.status ?? existing.status;
  const nextParent = body.parentId !== undefined ? body.parentId : existing.parentId;
  await assertParentAllowsPublication(nextParent, nextStatus);
  if (prevStatus === CONTENT_STATUS.PUBLISHED && (nextStatus !== CONTENT_STATUS.PUBLISHED || String(nextParent || '') !== String(existing.parentId || ''))) {
    await assertNoStrandedPublishedProducts(id, nextStatus, nextParent);
  }
  const patch = { ...body };
  unsetNullishFields(existing, patch, ['description', 'imageUrl', 'imageAlt', 'specDefaults']);
  await slugSvc.applySlugUpdateToPayload({
    Model: QuoteCategory,
    doc: existing,
    payload: patch,
    sourceField: 'name',
  });
  Object.assign(existing, patch);
  slugSvc.syncSlugLockOnStatus(existing, prevStatus, existing.status);
  await existing.save();
  if (prevImageUrl && prevImageUrl !== existing.imageUrl) {
    await mediaLifecycle.cleanupStaleGalleryAssets([prevImageUrl], existing.imageUrl ? [existing.imageUrl] : []);
  } else if (existing.imageUrl) {
    await mediaLifecycle.markMediaSaved([existing.imageUrl]);
  }
  await recordQuoteAuditAndRevalidate({
    entityType: PUBLICATION_ENTITY_TYPES.QUOTE_CATEGORY,
    existing,
    prevStatus,
    actor,
  });
  return toQuoteCategoryDto(existing.toObject());
}

async function updateCategoryStatus(id, status, actor) {
  const nextStatus = pubGuard.assertCanTransitionStatus(status, actor);
  const existing = await QuoteCategory.findById(id);
  if (!existing) return null;
  const prevStatus = existing.status;
  if (prevStatus !== nextStatus) {
    await assertParentAllowsPublication(existing.parentId, nextStatus);
    if (prevStatus === CONTENT_STATUS.PUBLISHED && nextStatus !== CONTENT_STATUS.PUBLISHED) {
      await assertNoStrandedPublishedProducts(id, nextStatus, existing.parentId);
    }
    existing.status = nextStatus;
    slugSvc.syncSlugLockOnStatus(existing, prevStatus, nextStatus);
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
  await assertCategorySafeToDelete(existing._id);
  await QuoteCategory.deleteOne({ _id: existing._id });
  if (existing.imageUrl) await mediaLifecycle.cleanupStaleGalleryAssets([existing.imageUrl], []);
  if (existing.status === CONTENT_STATUS.PUBLISHED) {
    triggerFrontendRevalidation(['/quote', `/quote/category/${existing.slug}`, '/sitemap.xml']);
  }
  return quoteDeleteResponseSchema.parse({ id: String(existing._id) });
}

module.exports = {
  createCategory,
  deleteCategory,
  listAdminCategories,
  updateCategory,
  updateCategoryStatus,
};
