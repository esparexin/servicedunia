const { calculateQuotePricing } = require('@servicedunia/contracts');
const quotationDto = require('./quoteQuotationDto');

const toIso = (val) => (val ? new Date(val).toISOString() : new Date().toISOString());

function toQuoteCategoryDto(doc) {
  return {
    id: String(doc._id),
    name: doc.name,
    slug: doc.slug,
    parentId: doc.parentId ? String(doc.parentId) : null,
    description: doc.description ?? null,
    imageUrl: doc.imageUrl ?? null,
    displayOrder: doc.displayOrder ?? 0,
    status: doc.status,
    createdAt: toIso(doc.createdAt),
    updatedAt: toIso(doc.updatedAt),
  };
}

function toPublicQuoteRef(doc) {
  if (!doc) return null;
  return { id: String(doc._id), name: doc.name, slug: doc.slug };
}

function toPublicQuoteProductDto(doc, categoryMap, brandMap) {
  const brand = doc.brandId ? toPublicQuoteRef(brandMap.get(String(doc.brandId))) : null;
  const categories = (doc.categoryIds || [])
    .map((id) => categoryMap.get(String(id)))
    .filter(Boolean)
    .map(toPublicQuoteRef);
  return {
    id: String(doc._id),
    slug: doc.slug,
    name: doc.name,
    ...(doc.productRole ? { productRole: doc.productRole } : {}),
    model: doc.model ?? null,
    ...(doc.mpn ? { mpn: doc.mpn } : {}),
    ...(doc.barcode ? { barcode: doc.barcode } : {}),
    ...(doc.gtin ? { gtin: doc.gtin } : {}),
    description: doc.description ?? null,
    unit: doc.unit || 'piece',
    specifications: doc.specifications && typeof doc.specifications === 'object' ? doc.specifications : {},
    brand,
    categories,
    variants: (doc.variants || []).map((v) => ({
      id: String(v._id),
      sku: v.sku ?? null,
      model: v.model ?? null,
      ...(v.mpn ? { mpn: v.mpn } : {}),
      ...(v.barcode ? { barcode: v.barcode } : {}),
      ...(v.gtin ? { gtin: v.gtin } : {}),
      options: v.options && typeof v.options === 'object' ? v.options : {},
    })),
    images: (doc.images || []).map((img) => ({
      url: img.url,
      altText: img.altText || '',
      isPrimary: Boolean(img.isPrimary),
    })),
  };
}

function toAdminQuoteProductListItem(doc) {
  return {
    id: String(doc._id),
    brandId: doc.brandId ? String(doc.brandId) : null,
    templateId: doc.templateId ? String(doc.templateId) : null,
    name: doc.name,
    slug: doc.slug,
    productRole: doc.productRole,
    model: doc.model ?? null,
    mpn: doc.mpn ?? null,
    barcode: doc.barcode ?? null,
    gtin: doc.gtin ?? null,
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

function toAdminQuoteProductDetail(doc, categoryMap, brandMap, targetProductMap = new Map()) {
  const brandDoc = doc.brandId ? brandMap.get(String(doc.brandId)) : null;
  const brand = brandDoc
    ? {
        id: String(brandDoc._id),
        name: brandDoc.name,
        slug: brandDoc.slug,
        aliases: Array.isArray(brandDoc.aliases) ? brandDoc.aliases : [],
      }
    : null;
  const base = toAdminQuoteProductListItem(doc);
  return {
    ...base,
    modelId: doc.modelId ? String(doc.modelId) : null,
    compatibleModelIds: (doc.compatibleModelIds || []).map((id) => String(id)),
    description: doc.description ?? null,
    unitId: doc.unitId ? String(doc.unitId) : null,
    specifications: doc.specifications && typeof doc.specifications === 'object' ? doc.specifications : {},
    brand,
    categories: (doc.categoryIds || []).map((id) => categoryMap.get(String(id))).filter(Boolean).map(toQuoteCategoryDto),
    variants: (doc.variants || []).map((v) => ({
      id: String(v._id),
      productId: String(doc._id),
      sku: v.sku ?? null,
      model: v.model ?? null,
      mpn: v.mpn ?? null,
      barcode: v.barcode ?? null,
      gtin: v.gtin ?? null,
      options: v.options && typeof v.options === 'object' ? v.options : {},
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
      url: img.url,
      altText: img.altText || '',
      sortOrder: img.sortOrder ?? 0,
      isPrimary: Boolean(img.isPrimary),
      rightsStatus: img.rightsStatus || 'manual_upload',
      createdAt: toIso(img.createdAt),
    })),
    relationships: (doc.relationships || []).map((rel) => {
      const target = targetProductMap.get(String(rel.targetProductId));
      return {
        id: String(rel._id),
        sourceProductId: String(doc._id),
        targetProductId: String(rel.targetProductId),
        relationshipType: rel.relationshipType,
        confirmedByAdmin: Boolean(rel.confirmedByAdmin),
        notes: rel.notes ?? null,
        targetProductName: target?.name,
        targetProductSlug: target?.slug,
        createdAt: toIso(rel.createdAt),
      };
    }),
    effectivePricing: calculateQuotePricing({
      mrpPaise: doc.mrpPaise ?? 0,
      offerPricePaise: doc.offerPricePaise ?? 0,
      discountType: doc.discountType,
      discountValue: doc.discountValue ?? 0,
      quantity: 1,
    }),
  };
}

module.exports = {
  toAdminQuoteProductDetail,
  toAdminQuoteProductListItem,
  toPublicQuoteProductDto,
  toPublicQuoteRef,
  toQuoteCategoryDto,
  ...quotationDto,
};
