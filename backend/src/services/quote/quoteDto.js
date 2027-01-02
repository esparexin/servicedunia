const {
  adminQuoteProductDetailResponseSchema,
  adminQuoteProductListItemSchema,
  calculateQuotePricing,
  publicQuoteProductSchema,
  quoteCategoryResponseSchema,
} = require('@servicedunia/contracts');
const { CONTENT_STATUS, PUBLICATION_ENTITY_TYPES } = require('../../constants');
const { escapeRegex } = require('../../utils/pagination');
const { recordPublicationAudit } = require('../publication.service');
const { triggerFrontendRevalidation } = require('../revalidation.service');
const quotationDto = require('./quoteQuotationDto');

function optStr(val) {
  return val === null || val === undefined || val === '' ? undefined : val;
}

function unsetNullishFields(doc, patch, fields) {
  for (const field of fields) {
    if (patch[field] === null || patch[field] === '') {
      doc.set(field, undefined);
      delete patch[field];
    }
  }
}

function pickDefinedOptional(source, fields) {
  const out = {};
  for (const field of fields) {
    const val = optStr(source[field]);
    if (val !== undefined) out[field] = val;
  }
  return out;
}

function mapVariantIdentifiers(v) {
  const mpn = optStr(v.mpn);
  const barcode = optStr(v.barcode);
  const gtin = optStr(v.gtin);
  return {
    id: String(v._id),
    sku: v.sku ?? null,
    model: v.model ?? null,
    ...(mpn ? { mpn } : {}),
    ...(barcode ? { barcode } : {}),
    ...(gtin ? { gtin } : {}),
    options: v.options && typeof v.options === 'object' ? v.options : {},
  };
}

const buildTextFieldOr = (rx) => [
  { name: rx },
  { model: rx },
  { mpn: rx },
  { 'variants.model': rx },
  { 'variants.mpn': rx },
  { 'variants.sku': rx },
];

function buildQuoteProductSearchOr(rawQuery, context = {}) {
  const trimmed = String(rawQuery || '').trim().replace(/\s+/g, ' ');
  const safe = escapeRegex(trimmed);
  if (!safe) return null;
  const clauses = buildTextFieldOr({ $regex: safe, $options: 'i' });
  const tokens = trimmed.split(' ').filter(Boolean);
  if (tokens.length > 1 && tokens.length <= 6) {
    clauses.push({
      $and: tokens.map((tok) => ({ $or: buildTextFieldOr({ $regex: escapeRegex(tok), $options: 'i' }) })),
    });
  }
  if (Array.isArray(context.brandIds) && context.brandIds.length > 0) {
    clauses.push({ brandId: { $in: context.brandIds } });
  }
  if (Array.isArray(context.categoryIds) && context.categoryIds.length > 0) {
    clauses.push({ categoryIds: { $in: context.categoryIds } });
  }
  for (const specClause of context.specClauses || []) {
    clauses.push(specClause);
  }
  return clauses;
}

async function recordQuoteAuditAndRevalidate({ entityType, existing, prevStatus, actor }) {
  await recordPublicationAudit({
    entityType,
    entityId: existing._id,
    entitySlug: existing.slug,
    entityTitle: existing.name,
    previousStatus: prevStatus,
    nextStatus: existing.status,
    actor,
  });
  if (existing.status === CONTENT_STATUS.PUBLISHED || prevStatus === CONTENT_STATUS.PUBLISHED) {
    const slugPath = entityType === PUBLICATION_ENTITY_TYPES.QUOTE_PRODUCT && existing.slug ? [`/quote/${existing.slug}`] : [];
    triggerFrontendRevalidation(['/quote', '/sitemap.xml', ...slugPath]);
  }
}

const toIso = (val) => (val ? new Date(val).toISOString() : new Date().toISOString());

function toQuoteCategoryDto(doc) {
  const description = optStr(doc.description);
  const imageUrl = optStr(doc.imageUrl);
  return quoteCategoryResponseSchema.parse({
    id: String(doc._id),
    name: doc.name,
    slug: doc.slug,
    parentId: doc.parentId ? String(doc.parentId) : null,
    ...(description !== undefined ? { description } : {}),
    ...(imageUrl !== undefined ? { imageUrl } : {}),
    displayOrder: doc.displayOrder ?? 0,
    status: doc.status,
    ...(typeof doc.productCount === 'number' ? { productCount: doc.productCount } : {}),
    createdAt: toIso(doc.createdAt),
    updatedAt: toIso(doc.updatedAt),
  });
}

function toPublicQuoteRef(doc) {
  if (!doc) return null;
  return { id: String(doc._id), name: doc.name, slug: doc.slug };
}

function toPublicQuoteProductDto(doc, categoryMap, brandMap) {
  const brand = doc.brandId ? toPublicQuoteRef(brandMap.get(String(doc.brandId))) : null;
  const categories = (doc.categoryIds || []).map((id) => categoryMap.get(String(id))).filter(Boolean).map(toPublicQuoteRef);
  return publicQuoteProductSchema.parse({
    id: String(doc._id),
    slug: doc.slug,
    name: doc.name,
    ...(doc.productRole ? { productRole: doc.productRole } : {}),
    model: doc.model ?? null,
    ...pickDefinedOptional(doc, ['mpn', 'barcode', 'gtin']),
    description: doc.description ?? null,
    unit: doc.unit || 'piece',
    specifications: doc.specifications && typeof doc.specifications === 'object' ? doc.specifications : {},
    brand,
    categories,
    variants: (doc.variants || []).map(mapVariantIdentifiers),
    images: (doc.images || []).map((img) => ({
      url: img.url,
      altText: img.altText || '',
      isPrimary: Boolean(img.isPrimary),
    })),
    ...(doc.updatedAt ? { updatedAt: toIso(doc.updatedAt) } : {}),
  });
}

function buildAdminProductListRaw(doc) {
  return {
    id: String(doc._id),
    brandId: doc.brandId ? String(doc.brandId) : null,
    ...(doc.templateId ? { templateId: String(doc.templateId) } : {}),
    name: doc.name,
    slug: doc.slug,
    ...(doc.productRole ? { productRole: doc.productRole } : {}),
    model: doc.model ?? null,
    ...pickDefinedOptional(doc, ['mpn', 'barcode', 'gtin']),
    unit: doc.unit || 'piece',
    specReviewRequired: Boolean(doc.specReviewRequired),
    status: doc.status,
    mrpPaise: doc.mrpPaise ?? 0,
    offerPricePaise: doc.offerPricePaise ?? 0,
    discountType: doc.discountType,
    discountValue: doc.discountValue ?? 0,
    createdAt: toIso(doc.createdAt),
    updatedAt: toIso(doc.updatedAt),
  };
}

function toAdminQuoteProductListItem(doc) {
  return adminQuoteProductListItemSchema.parse(buildAdminProductListRaw(doc));
}

function toAdminQuoteProductDetail(doc, categoryMap, brandMap) {
  const brandDoc = doc.brandId ? brandMap.get(String(doc.brandId)) : null;
  const brand = brandDoc
    ? {
        id: String(brandDoc._id),
        name: brandDoc.name,
        slug: brandDoc.slug,
        ...(Array.isArray(brandDoc.aliases) ? { aliases: brandDoc.aliases } : {}),
      }
    : null;
  return adminQuoteProductDetailResponseSchema.parse({
    ...buildAdminProductListRaw(doc),
    ...(doc.modelId ? { modelId: String(doc.modelId) } : {}),
    compatibleModelIds: (doc.compatibleModelIds || []).map((id) => String(id)),
    description: doc.description ?? null,
    ...(doc.unitId ? { unitId: String(doc.unitId) } : {}),
    specifications: doc.specifications && typeof doc.specifications === 'object' ? doc.specifications : {},
    brand,
    categories: (doc.categoryIds || []).map((id) => categoryMap.get(String(id))).filter(Boolean).map(toQuoteCategoryDto),
    variants: (doc.variants || []).map((v) => ({
      ...mapVariantIdentifiers(v),
      productId: String(doc._id),
      mrpPaise: v.mrpPaise ?? null,
      offerPricePaise: v.offerPricePaise ?? null,
      discountType: v.discountType ?? null,
      discountValue: v.discountValue ?? null,
      createdAt: toIso(v.createdAt),
      updatedAt: toIso(v.updatedAt),
    })),
    images: (doc.images || []).map((img) => ({
      id: String(img._id),
      productId: String(doc._id),
      variantId: img.variantId ? String(img.variantId) : null,
      ...(img.public_id ? { public_id: img.public_id } : {}),
      url: img.url,
      altText: img.altText || '',
      sortOrder: img.sortOrder ?? 0,
      isPrimary: Boolean(img.isPrimary),
      rightsStatus: img.rightsStatus || 'manual_upload',
      createdAt: toIso(img.createdAt),
    })),
    relationships: (doc.relationships || []).map((rel) => ({
      id: String(rel._id),
      sourceProductId: String(doc._id),
      targetProductId: String(rel.targetProductId),
      relationshipType: rel.relationshipType,
      confirmedByAdmin: Boolean(rel.confirmedByAdmin),
      notes: rel.notes ?? null,
      createdAt: toIso(rel.createdAt),
    })),
    effectivePricing: calculateQuotePricing({
      mrpPaise: doc.mrpPaise ?? 0,
      offerPricePaise: doc.offerPricePaise ?? 0,
      discountType: doc.discountType,
      discountValue: doc.discountValue ?? 0,
      quantity: 1,
    }),
  });
}

module.exports = {
  buildQuoteProductSearchOr,
  optStr,
  pickDefinedOptional,
  recordQuoteAuditAndRevalidate,
  toAdminQuoteProductDetail,
  toAdminQuoteProductListItem,
  toPublicQuoteProductDto,
  toPublicQuoteRef,
  toQuoteCategoryDto,
  unsetNullishFields,
  ...quotationDto,
};
