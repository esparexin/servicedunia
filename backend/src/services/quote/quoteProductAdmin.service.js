const {
  QUOTE_PRODUCT_IMAGE_LIMITS,
  adminQuoteProductListResponseSchema,
  quoteDeleteResponseSchema,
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
const { assertHasPublishedCategory } = require('./quoteCatalogueFilters');
const {
  buildQuoteProductSearchOr,
  pickDefinedOptional,
  recordQuoteAuditAndRevalidate,
  toAdminQuoteProductDetail,
  toAdminQuoteProductListItem,
  unsetNullishFields,
} = require('./quoteDto');
const { assertCanMutateProductPricing, cleanVerificationSourcesList } = require('./quoteDtoHelpers');
const { resolveProductForm } = require('./quoteFormTemplates.service');
const { resolveSpecsForProductUpdate } = require('./quoteSpecReview.service');

const OPTIONAL_PRODUCT_FIELDS = [
  'brandId', 'templateId', 'modelId', 'unitId', 'model', 'mpn', 'barcode', 'gtin', 'description', 'lastVerifiedAt',
];

async function validateAndCleanSpecs(categoryIds, templateId, specs, status) {
  const { cleaned } = await resolveSpecsForProductUpdate({
    resolveFormFn: resolveProductForm,
    categoryIds,
    templateId,
    specifications: specs,
    nextStatus: status,
    enforceRequired: true,
  });
  return cleaned;
}

function assertPublishedImagesCount(status, images = []) {
  const { MIN_FOR_PUBLISHED, MAX_PER_PRODUCT } = QUOTE_PRODUCT_IMAGE_LIMITS;
  if (images.length > MAX_PER_PRODUCT) {
    throw Object.assign(new Error(`Product cannot have more than ${MAX_PER_PRODUCT} images`), { status: 400 });
  }
  if (status === CONTENT_STATUS.PUBLISHED && images.length < MIN_FOR_PUBLISHED) {
    throw Object.assign(
      new Error(`Published products must have between ${MIN_FOR_PUBLISHED} and ${MAX_PER_PRODUCT} images`),
      { status: 400 },
    );
  }
}

async function assertValidBrandReference(brandId) {
  if (brandId === undefined || brandId === null) return;
  const exists = await DeviceBrand.exists({ _id: brandId, isDeleted: { $ne: true } });
  if (!exists) throw Object.assign(new Error('Invalid brand reference'), { status: 400 });
}

async function hydrateProductDetail(doc, actor = null) {
  const [categories, brand] = await Promise.all([
    doc.categoryIds?.length ? QuoteCategory.find({ _id: { $in: doc.categoryIds } }).lean() : Promise.resolve([]),
    doc.brandId ? DeviceBrand.findById(doc.brandId).lean() : Promise.resolve(null),
  ]);
  const catMap = new Map(categories.map((c) => [String(c._id), c]));
  const brandMap = brand ? new Map([[String(brand._id), brand]]) : new Map();
  return toAdminQuoteProductDetail(doc, catMap, brandMap, actor);
}

async function listAdminProducts(query = {}, actor = null) {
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
    items: rows.map((row) => toAdminQuoteProductListItem(row, actor)),
    total,
  });
}

async function getAdminProductById(id, actor = null) {
  const doc = await QuoteProduct.findById(id).lean();
  return doc ? hydrateProductDetail(doc, actor) : null;
}

async function createProduct(body, actor) {
  const status = resolveCreateStatus(body, actor);
  assertCanMutateProductPricing(body, null, actor);
  assertPublishedImagesCount(status, body.images || []);
  if (status === CONTENT_STATUS.PUBLISHED) await assertHasPublishedCategory(body.categoryIds);
  await assertValidBrandReference(body.brandId);
  const slug = await resolveSlugForCreate({
    Model: QuoteProduct,
    sourceText: body.name,
    requestedSlug: body.slug,
    fieldName: 'name',
  });
  const cleanedSpecs = await validateAndCleanSpecs(body.categoryIds, body.templateId, body.specifications, status);
  const created = await QuoteProduct.create({
    ...pickDefinedOptional(body, OPTIONAL_PRODUCT_FIELDS),
    categoryIds: body.categoryIds || [],
    compatibleModelIds: body.compatibleModelIds || [],
    features: Array.isArray(body.features) ? body.features.map((s) => s.trim()).filter(Boolean) : [],
    verificationSources: cleanVerificationSourcesList(body.verificationSources),
    name: body.name.trim(),
    slug,
    productRole: body.productRole,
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
  if (status === CONTENT_STATUS.PUBLISHED) triggerFrontendRevalidation(['/quote', '/sitemap.xml', `/quote/${created.slug}`]);
  return hydrateProductDetail(created.toObject(), actor);
}

async function updateProduct(id, body, actor) {
  const existing = await QuoteProduct.findById(id);
  if (!existing) return null;
  assertCanUpdateContent(existing, body, actor);
  assertCanMutateProductPricing(body, existing, actor);
  const nextStatus = body.status ?? existing.status;
  assertPublishedImagesCount(nextStatus, body.images ?? existing.images ?? []);
  if (nextStatus === CONTENT_STATUS.PUBLISHED) {
    await assertHasPublishedCategory(body.categoryIds ?? existing.categoryIds);
  }
  if (body.brandId !== undefined) await assertValidBrandReference(body.brandId);
  const prevStatus = existing.status;
  const previousImages = Array.isArray(body.images) ? [...(existing.images || [])] : [];
  const patch = { ...body };
  unsetNullishFields(existing, patch, OPTIONAL_PRODUCT_FIELDS);
  if (patch.verificationSources !== undefined) patch.verificationSources = cleanVerificationSourcesList(patch.verificationSources);
  const specsOrContextChanged =
    patch.specifications !== undefined ||
    patch.categoryIds !== undefined ||
    patch.templateId !== undefined ||
    (prevStatus !== CONTENT_STATUS.PUBLISHED && nextStatus === CONTENT_STATUS.PUBLISHED);
  const resolvedSpecs = await resolveSpecsForProductUpdate({
    resolveFormFn: resolveProductForm,
    categoryIds: patch.categoryIds ?? existing.categoryIds,
    templateId: patch.templateId !== undefined ? patch.templateId : existing.templateId,
    specifications: patch.specifications !== undefined ? patch.specifications : existing.specifications,
    nextStatus,
    enforceRequired: specsOrContextChanged,
  });
  patch.specifications = resolvedSpecs.cleaned;
  if (body.specReviewRequired === undefined) patch.specReviewRequired = resolvedSpecs.specReviewRequired;
  await applySlugUpdateToPayload({
    Model: QuoteProduct,
    doc: existing,
    payload: patch,
    sourceField: 'name',
  });
  Object.assign(existing, patch);
  syncSlugLockOnStatus(existing, prevStatus, existing.status);
  await existing.save();
  if (previousImages.length > 0) await mediaLifecycle.cleanupStaleGalleryAssets(previousImages, existing.images || []);
  else if (Array.isArray(body.images)) await mediaLifecycle.markMediaSaved(existing.images || []);
  await recordQuoteAuditAndRevalidate({
    entityType: PUBLICATION_ENTITY_TYPES.QUOTE_PRODUCT,
    existing,
    prevStatus,
    actor,
  });
  return hydrateProductDetail(existing.toObject(), actor);
}

async function updateProductStatus(id, status, actor) {
  const nextStatus = assertCanTransitionStatus(status, actor);
  const existing = await QuoteProduct.findById(id);
  if (!existing) return null;
  assertPublishedImagesCount(nextStatus, existing.images || []);
  if (nextStatus === CONTENT_STATUS.PUBLISHED) await assertHasPublishedCategory(existing.categoryIds);
  await validateAndCleanSpecs(existing.categoryIds, existing.templateId, existing.specifications, nextStatus);
  const prevStatus = existing.status;
  if (prevStatus !== nextStatus) {
    existing.status = nextStatus;
    if (nextStatus === CONTENT_STATUS.PUBLISHED) existing.specReviewRequired = false;
    syncSlugLockOnStatus(existing, prevStatus, nextStatus);
    await existing.save();
    await recordQuoteAuditAndRevalidate({
      entityType: PUBLICATION_ENTITY_TYPES.QUOTE_PRODUCT,
      existing,
      prevStatus,
      actor,
    });
  }
  return hydrateProductDetail(existing.toObject(), actor);
}

async function deleteProduct(id, actor) {
  const existing = await QuoteProduct.findById(id);
  if (!existing) return null;
  assertCanUpdateContent(existing, {}, actor);
  existing.isDeleted = true;
  existing.deletedAt = new Date();
  await existing.save();
  if (existing.status === CONTENT_STATUS.PUBLISHED) triggerFrontendRevalidation(['/quote', '/sitemap.xml', `/quote/${existing.slug}`]);
  return quoteDeleteResponseSchema.parse({ id: String(existing._id) });
}

module.exports = {
  assertPublishedImagesCount,
  createProduct,
  deleteProduct,
  getAdminProductById,
  hydrateProductDetail,
  listAdminProducts,
  updateProduct,
  updateProductStatus,
  validateAndCleanSpecs,
};
