const {
  PERMISSIONS,
  adminQuoteProductDetailResponseSchema,
  adminQuoteProductListItemSchema,
  calculateQuotePricing,
  hasPermission,
  publicQuoteProductSchema,
  quoteCategoryResponseSchema,
} = require('@servicedunia/contracts');
const { CONTENT_STATUS, PUBLICATION_ENTITY_TYPES } = require('../../constants');
const { recordPublicationAudit } = require('../publication.service');
const { triggerFrontendRevalidation } = require('../revalidation.service');
const {
  buildQuoteProductSearchOr,
  cleanVerificationSourcesList,
  listPagedNamedQuoteDocs,
  optStr,
  pickDefinedOptional,
  toIso,
  unsetNullishFields,
} = require('./quoteDtoHelpers');
const quotationDto = require('./quoteQuotationDto');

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
    const slugPath =
      entityType === PUBLICATION_ENTITY_TYPES.QUOTE_PRODUCT && existing.slug
        ? [`/quote/${existing.slug}`]
        : entityType === PUBLICATION_ENTITY_TYPES.QUOTE_CATEGORY && existing.slug
          ? [`/quote/category/${existing.slug}`]
          : [];
    triggerFrontendRevalidation(['/quote', '/sitemap.xml', ...slugPath]);
  }
}

function toCleanSeoDto(seo) {
  if (!seo || typeof seo !== 'object') return undefined;
  const out = pickDefinedOptional(seo, ['metaTitle', 'metaDescription', 'canonicalUrl', 'ogTitle', 'ogDescription', 'ogImage']);
  if (Array.isArray(seo.keywords) && seo.keywords.length > 0) out.keywords = seo.keywords.filter(Boolean);
  return Object.keys(out).length > 0 ? out : undefined;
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

function cleanFeaturesList(raw) {
  return Array.isArray(raw) ? raw.map((item) => String(item || '').trim()).filter(Boolean) : [];
}

function toQuoteCategoryDto(doc) {
  const description = optStr(doc.description);
  const imageUrl = optStr(doc.imageUrl);
  const imageAlt = optStr(doc.imageAlt);
  const seo = toCleanSeoDto(doc.seo);
  const hasDefaults = doc.specDefaults && typeof doc.specDefaults === 'object' && Object.keys(doc.specDefaults).length > 0;
  return quoteCategoryResponseSchema.parse({
    id: String(doc._id), name: doc.name, slug: doc.slug, parentId: doc.parentId ? String(doc.parentId) : null,
    ...(description !== undefined ? { description } : {}), ...(imageUrl !== undefined ? { imageUrl } : {}),
    ...(imageAlt !== undefined ? { imageAlt } : {}), ...(seo !== undefined ? { seo } : {}),
    displayOrder: doc.displayOrder ?? 0,
    ...(doc.inheritParentAttributes === false ? { inheritParentAttributes: false } : {}),
    ...(hasDefaults ? { specDefaults: doc.specDefaults } : {}),
    status: doc.status, ...(typeof doc.productCount === 'number' ? { productCount: doc.productCount } : {}),
    createdAt: toIso(doc.createdAt), updatedAt: toIso(doc.updatedAt),
  });
}

function toPublicQuoteRef(doc) {
  if (!doc) return null;
  return { id: String(doc._id), name: doc.name, slug: doc.slug };
}

function toPublicQuoteProductDto(doc, categoryMap, brandMap, specMetadata) {
  const brand = doc.brandId ? toPublicQuoteRef(brandMap.get(String(doc.brandId))) : null;
  const categories = (doc.categoryIds || []).map((id) => categoryMap.get(String(id))).filter(Boolean).map(toPublicQuoteRef);
  const features = cleanFeaturesList(doc.features);
  return publicQuoteProductSchema.parse({
    id: String(doc._id), slug: doc.slug, name: doc.name, ...(doc.productRole ? { productRole: doc.productRole } : {}),
    model: doc.model ?? null, ...pickDefinedOptional(doc, ['mpn', 'barcode', 'gtin']),
    description: doc.description ?? null, ...(features.length > 0 ? { features } : {}),
    unit: doc.unit || 'piece',
    specifications: doc.specifications && typeof doc.specifications === 'object' ? doc.specifications : {},
    ...(Array.isArray(specMetadata) && specMetadata.length > 0 ? { specMetadata } : {}),
    brand, categories, variants: (doc.variants || []).map(mapVariantIdentifiers),
    images: (doc.images || []).map((img) => ({ url: img.url, altText: img.altText || '', isPrimary: Boolean(img.isPrimary) })),
    ...(doc.updatedAt ? { updatedAt: toIso(doc.updatedAt) } : {}),
  });
}

function buildAdminProductListRaw(doc, actor = null) {
  const canReadPricing = !actor || hasPermission(actor, PERMISSIONS.QUOTE_PRODUCTS_PRICING_READ);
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
    ...(canReadPricing
      ? {
          mrpPaise: doc.mrpPaise ?? 0,
          offerPricePaise: doc.offerPricePaise ?? 0,
          discountType: doc.discountType,
          discountValue: doc.discountValue ?? 0,
        }
      : {}),
    createdAt: toIso(doc.createdAt),
    updatedAt: toIso(doc.updatedAt),
  };
}

function toAdminQuoteProductListItem(doc, actor = null) {
  return adminQuoteProductListItemSchema.parse(buildAdminProductListRaw(doc, actor));
}

function toAdminQuoteProductDetail(doc, categoryMap, brandMap, actor = null) {
  const canReadPricing = !actor || hasPermission(actor, PERMISSIONS.QUOTE_PRODUCTS_PRICING_READ);
  const brandDoc = doc.brandId ? brandMap.get(String(doc.brandId)) : null;
  const brand = brandDoc
    ? {
        id: String(brandDoc._id),
        name: brandDoc.name,
        slug: brandDoc.slug,
        ...(Array.isArray(brandDoc.aliases) ? { aliases: brandDoc.aliases } : {}),
      }
    : null;
  const verificationSources = cleanVerificationSourcesList(doc.verificationSources);
  const lastVerifiedAt = optStr(doc.lastVerifiedAt);
  return adminQuoteProductDetailResponseSchema.parse({
    ...buildAdminProductListRaw(doc, actor),
    ...(doc.modelId ? { modelId: String(doc.modelId) } : {}),
    compatibleModelIds: (doc.compatibleModelIds || []).map((id) => String(id)),
    description: doc.description ?? null,
    ...(cleanFeaturesList(doc.features).length > 0 ? { features: cleanFeaturesList(doc.features) } : {}),
    ...(doc.unitId ? { unitId: String(doc.unitId) } : {}),
    ...(verificationSources.length > 0 ? { verificationSources } : {}),
    ...(lastVerifiedAt !== undefined ? { lastVerifiedAt } : {}),
    specifications: doc.specifications && typeof doc.specifications === 'object' ? doc.specifications : {},
    brand,
    categories: (doc.categoryIds || []).map((id) => categoryMap.get(String(id))).filter(Boolean).map(toQuoteCategoryDto),
    variants: (doc.variants || []).map((v) => ({
      ...mapVariantIdentifiers(v),
      productId: String(doc._id),
      ...(canReadPricing
        ? {
            mrpPaise: v.mrpPaise ?? null,
            offerPricePaise: v.offerPricePaise ?? null,
            discountType: v.discountType ?? null,
            discountValue: v.discountValue ?? null,
          }
        : {}),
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
    ...(canReadPricing
      ? {
          effectivePricing: calculateQuotePricing({
            mrpPaise: doc.mrpPaise ?? 0,
            offerPricePaise: doc.offerPricePaise ?? 0,
            discountType: doc.discountType,
            discountValue: doc.discountValue ?? 0,
            quantity: 1,
          }),
        }
      : {}),
  });
}

module.exports = {
  buildQuoteProductSearchOr,
  cleanVerificationSourcesList,
  listPagedNamedQuoteDocs,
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
