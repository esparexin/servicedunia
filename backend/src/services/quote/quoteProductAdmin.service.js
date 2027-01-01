const {
  QUOTE_PRODUCT_IMAGE_LIMITS,
  adminQuoteProductListResponseSchema,
  cleanSpecificationsForSave,
  validateSpecificationsAgainstFields,
} = require('@servicedunia/contracts');
const { CONTENT_STATUS, PUBLICATION_ENTITY_TYPES } = require('../../constants');
const DeviceBrand = require('../../models/deviceBrand.model');
const QuoteCategory = require('../../models/quoteCategory.model');
const QuoteProduct = require('../../models/quoteProduct.model');
const mediaLifecycle = require('../mediaLifecycle.service');
const { assertCanTransitionStatus, assertCanUpdateContent, resolveCreateStatus } = require('../publication.guard');
const { recordPublicationAudit } = require('../publication.service');
const { triggerFrontendRevalidation } = require('../revalidation.service');
const { applySlugUpdateToPayload, resolveSlugForCreate, syncSlugLockOnStatus } = require('../slug.service');
const {
  buildQuoteProductSearchOr,
  recordQuoteAuditAndRevalidate,
  toAdminQuoteProductDetail,
  toAdminQuoteProductListItem,
} = require('./quoteDto');
const { resolveProductForm } = require('./quoteFormTemplates.service');

async function validateAndCleanSpecs(categoryIds, templateId, specs, status) {
  const { fields } = await resolveProductForm({
    categoryIds: (categoryIds || []).map((id) => String(id)),
    templateId: templateId ? String(templateId) : null,
  });
  const cleaned = cleanSpecificationsForSave(specs || {}, fields);
  const specErr = validateSpecificationsAgainstFields(fields, cleaned, {
    enforceRequired: status === CONTENT_STATUS.PUBLISHED,
  });
  if (specErr) throw Object.assign(new Error(specErr), { status: 400 });
  return cleaned;
}

function assertPublishedImagesCount(status, images = []) {
  if (status !== CONTENT_STATUS.PUBLISHED) return;
  const { MIN_FOR_PUBLISHED, MAX_PER_PRODUCT } = QUOTE_PRODUCT_IMAGE_LIMITS;
  if (images.length < MIN_FOR_PUBLISHED || images.length > MAX_PER_PRODUCT) {
    throw Object.assign(
      new Error(`Published products must have between ${MIN_FOR_PUBLISHED} and ${MAX_PER_PRODUCT} images`),
      { status: 400 },
    );
  }
}

async function hydrateProductDetail(doc) {
  const [categories, brand] = await Promise.all([
    doc.categoryIds?.length ? QuoteCategory.find({ _id: { $in: doc.categoryIds } }).lean() : Promise.resolve([]),
    doc.brandId ? DeviceBrand.findById(doc.brandId).lean() : Promise.resolve(null),
  ]);
  const catMap = new Map(categories.map((c) => [String(c._id), c]));
  const brandMap = brand ? new Map([[String(brand._id), brand]]) : new Map();
  return toAdminQuoteProductDetail(doc, catMap, brandMap);
}

async function listAdminProducts(query = {}) {
  const filter = {};
  if (query.status) filter.status = query.status;
  if (query.brandId) filter.brandId = query.brandId;
  if (query.categoryId) filter.categoryIds = query.categoryId;
  if (query.productRole) filter.productRole = query.productRole;
  const searchOr = buildQuoteProductSearchOr(query.q);
  if (searchOr) filter.$or = searchOr;
  const limit = Math.min(Number(query.limit) || 50, 100);
  const offset = Math.max(Number(query.offset) || 0, 0);
  const [rows, total] = await Promise.all([
    QuoteProduct.find(filter).sort({ createdAt: -1 }).skip(offset).limit(limit).lean(),
    QuoteProduct.countDocuments(filter),
  ]);
  return adminQuoteProductListResponseSchema.parse({
    items: rows.map(toAdminQuoteProductListItem),
    total,
  });
}

async function getAdminProductById(id) {
  const doc = await QuoteProduct.findById(id).lean();
  return doc ? hydrateProductDetail(doc) : null;
}

async function createProduct(body, actor) {
  const status = resolveCreateStatus(body, actor);
  assertPublishedImagesCount(status, body.images || []);
  const slug = await resolveSlugForCreate({
    Model: QuoteProduct,
    sourceText: body.name,
    requestedSlug: body.slug,
    fieldName: 'name',
  });
  const cleanedSpecs = await validateAndCleanSpecs(body.categoryIds, body.templateId, body.specifications, status);
  const optionalCreateVal = (val) => (val === null || val === undefined || val === '' ? undefined : val);
  const created = await QuoteProduct.create({
    brandId: body.brandId ?? null,
    categoryIds: body.categoryIds || [],
    templateId: body.templateId ?? null,
    modelId: body.modelId ?? null,
    unitId: body.unitId ?? null,
    compatibleModelIds: body.compatibleModelIds || [],
    name: body.name.trim(),
    slug,
    productRole: body.productRole,
    model: body.model ?? null,
    mpn: optionalCreateVal(body.mpn),
    barcode: optionalCreateVal(body.barcode),
    gtin: optionalCreateVal(body.gtin),
    description: body.description ?? null,
    unit: body.unit || 'piece',
    specifications: cleanedSpecs,
    specReviewRequired: Boolean(body.specReviewRequired),
    status,
    slugLocked: status !== CONTENT_STATUS.DRAFT,
    mrpPaise: body.mrpPaise ?? 0,
    offerPricePaise: body.offerPricePaise ?? 0,
    discountType: body.discountType,
    discountValue: body.discountValue ?? 0,
    variants: body.variants || [],
    images: body.images || [],
  });
  await mediaLifecycle.markMediaSaved(created.images || []);
  await recordPublicationAudit({
    entityType: PUBLICATION_ENTITY_TYPES.QUOTE_PRODUCT,
    entityId: created._id,
    entitySlug: created.slug,
    entityTitle: created.name,
    previousStatus: CONTENT_STATUS.DRAFT,
    nextStatus: status,
    actor,
  });
  if (status === CONTENT_STATUS.PUBLISHED) triggerFrontendRevalidation(['/quote']);
  return hydrateProductDetail(created.toObject());
}

async function updateProduct(id, body, actor) {
  const existing = await QuoteProduct.findById(id);
  if (!existing) return null;
  assertCanUpdateContent(existing, body, actor);
  const nextStatus = body.status ?? existing.status;
  assertPublishedImagesCount(nextStatus, existing.images || []);
  await validateAndCleanSpecs(existing.categoryIds, existing.templateId, existing.specifications, nextStatus);
  const prevStatus = existing.status;
  const patch = { ...body };
  for (const field of ['mpn', 'barcode', 'gtin']) {
    if (patch[field] === null || patch[field] === '') {
      existing.set(field, undefined);
      delete patch[field];
    }
  }
  if (patch.specifications !== undefined || nextStatus === CONTENT_STATUS.PUBLISHED) {
    patch.specifications = await validateAndCleanSpecs(
      patch.categoryIds ?? existing.categoryIds,
      patch.templateId !== undefined ? patch.templateId : existing.templateId,
      patch.specifications !== undefined ? patch.specifications : existing.specifications,
      nextStatus,
    );
  }
  await applySlugUpdateToPayload({
    Model: QuoteProduct,
    doc: existing,
    payload: patch,
    sourceField: 'name',
  });
  Object.assign(existing, patch);
  syncSlugLockOnStatus(existing, prevStatus, existing.status);
  await existing.save();
  await recordQuoteAuditAndRevalidate({
    entityType: PUBLICATION_ENTITY_TYPES.QUOTE_PRODUCT,
    existing,
    prevStatus,
    actor,
  });
  return hydrateProductDetail(existing.toObject());
}

async function updateProductStatus(id, status, actor) {
  const nextStatus = assertCanTransitionStatus(status, actor);
  const existing = await QuoteProduct.findById(id);
  if (!existing) return null;
  assertPublishedImagesCount(nextStatus, existing.images || []);
  await validateAndCleanSpecs(existing.categoryIds, existing.templateId, existing.specifications, nextStatus);
  const prevStatus = existing.status;
  if (prevStatus !== nextStatus) {
    existing.status = nextStatus;
    syncSlugLockOnStatus(existing, prevStatus, nextStatus);
    await existing.save();
    await recordQuoteAuditAndRevalidate({
      entityType: PUBLICATION_ENTITY_TYPES.QUOTE_PRODUCT,
      existing,
      prevStatus,
      actor,
    });
  }
  return hydrateProductDetail(existing.toObject());
}

async function deleteProduct(id, actor) {
  const existing = await QuoteProduct.findById(id);
  if (!existing) return null;
  assertCanUpdateContent(existing, {}, actor);
  existing.isDeleted = true;
  existing.deletedAt = new Date();
  await existing.save();
  if (existing.status === CONTENT_STATUS.PUBLISHED) triggerFrontendRevalidation(['/quote']);
  return { id: String(existing._id) };
}

module.exports = {
  createProduct,
  deleteProduct,
  getAdminProductById,
  hydrateProductDetail,
  listAdminProducts,
  updateProduct,
  updateProductStatus,
};
