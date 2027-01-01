const {
  PRICING_DISCOUNT_TYPES,
  QUOTE_DELIVERY_STATUS,
  QUOTE_ITEM_PRICING_STATUS,
  QUOTE_ITEM_TYPE,
  QUOTE_PRODUCT_ROLE,
  QUOTE_STATUS,
  resolveCanonicalQuoteBrand,
} = require('@servicedunia/contracts');
const { CONTENT_STATUS } = require('../constants');

const LOCAL_ASSET_URL_PATTERN = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//i;

function normalizePgStatus(rawStatus) {
  const value = String(rawStatus || '').trim().toLowerCase();
  if (value === 'published' || value === 'active') return CONTENT_STATUS.PUBLISHED;
  if (value === 'archived' || value === 'inactive') return CONTENT_STATUS.ARCHIVED;
  return CONTENT_STATUS.DRAFT;
}

function normalizeBrandSlugForMigration(brandRow) {
  if (!brandRow) return null;
  for (const candidate of [brandRow.slug, brandRow.name].filter(Boolean)) {
    const resolved = resolveCanonicalQuoteBrand(candidate);
    if (resolved.status === 'canonical' || resolved.status === 'alias') {
      return resolved.brand.slug;
    }
  }
  return String(brandRow.slug || brandRow.name || '').trim().toLowerCase();
}

function mapPgProductToDoc(row, maps) {
  const warnings = [];
  const brandSlug = normalizeBrandSlugForMigration(row.brand);
  const brandId = brandSlug ? maps.brandIdBySlug.get(brandSlug) || null : null;
  const categoryIds = (row.categorySlugs || []).map((s) => maps.categoryIdBySlug.get(s)).filter(Boolean);
  const templateId = row.templateSlug ? maps.templateIdBySlug.get(row.templateSlug) || null : null;
  const status = normalizePgStatus(row.status);
  const mrpPaise = Math.max(0, Number(row.mrpPaise) || 0);
  const offerPricePaise = Math.max(0, Number(row.offerPricePaise) || 0);

  if (mrpPaise > 0 && offerPricePaise > mrpPaise) {
    throw new Error(`Product "${row.slug}" violates offerPricePaise <= mrpPaise invariant`);
  }

  const variants = (row.variants || []).map((v) => ({
    legacyId: v.legacyId,
    sku: v.sku || null,
    model: v.model || null,
    mpn: v.mpn || undefined,
    barcode: v.barcode || undefined,
    gtin: v.gtin || undefined,
    options: v.options && typeof v.options === 'object' ? v.options : {},
    mrpPaise: v.mrpPaise == null ? null : Number(v.mrpPaise),
    offerPricePaise: v.offerPricePaise == null ? null : Number(v.offerPricePaise),
    discountType: v.discountType || null,
    discountValue: v.discountValue == null ? null : Number(v.discountValue),
  }));

  const images = (row.images || []).map((img, index) => {
    if (LOCAL_ASSET_URL_PATTERN.test(String(img.url || ''))) {
      warnings.push(`Product "${row.slug}" image[${index}] references local URL "${img.url}"`);
    }
    return {
      legacyId: img.legacyId,
      public_id: '',
      url: img.url,
      altText: img.altText || '',
      sortOrder: Number(img.sortOrder) || index,
      isPrimary: Boolean(img.isPrimary),
      rightsStatus: img.rightsStatus || 'manual_upload',
    };
  });

  return {
    warnings,
    doc: {
      legacyId: row.legacyId,
      brandId,
      categoryIds,
      templateId,
      name: row.name,
      slug: row.slug,
      productRole: Object.values(QUOTE_PRODUCT_ROLE).includes(row.productRole)
        ? row.productRole
        : QUOTE_PRODUCT_ROLE.MAIN_PRODUCT,
      model: row.model || null,
      mpn: row.mpn || undefined,
      barcode: row.barcode || undefined,
      gtin: row.gtin || undefined,
      description: row.description || null,
      unit: row.unit || 'piece',
      specifications: row.specifications && typeof row.specifications === 'object' ? row.specifications : {},
      specReviewRequired: Boolean(row.specReviewRequired),
      status,
      slugLocked: status !== CONTENT_STATUS.DRAFT,
      mrpPaise,
      offerPricePaise,
      discountType: Object.values(PRICING_DISCOUNT_TYPES).includes(row.discountType)
        ? row.discountType
        : PRICING_DISCOUNT_TYPES.NONE,
      discountValue: Math.max(0, Number(row.discountValue) || 0),
      variants,
      images,
      relationships: [],
    },
  };
}

function mapPgQuotationLine(item, maps) {
  const productMatch = item.productLegacyId ? maps.productByLegacyId.get(item.productLegacyId) : null;
  const variantId =
    productMatch && item.variantLegacyId ? productMatch.variantIdByLegacyId.get(item.variantLegacyId) || null : null;
  return {
    legacyId: item.legacyId,
    productId: productMatch ? productMatch.productId : null,
    variantId,
    itemType: Object.values(QUOTE_ITEM_TYPE).includes(item.itemType) ? item.itemType : QUOTE_ITEM_TYPE.CATALOGUE,
    pricingStatus: Object.values(QUOTE_ITEM_PRICING_STATUS).includes(item.pricingStatus)
      ? item.pricingStatus
      : QUOTE_ITEM_PRICING_STATUS.QUOTED,
    productName: item.productName,
    productSlug: item.productSlug,
    variantModel: item.variantModel || null,
    requestedSpecs: item.requestedSpecs || null,
    sku: item.sku || null,
    unit: item.unit || 'piece',
    quantity: Math.max(1, Number(item.quantity) || 1),
    mrpPaise: Math.max(0, Number(item.mrpPaise) || 0),
    offerPricePaise: Math.max(0, Number(item.offerPricePaise) || 0),
    discountType: Object.values(PRICING_DISCOUNT_TYPES).includes(item.discountType)
      ? item.discountType
      : PRICING_DISCOUNT_TYPES.NONE,
    discountValue: Math.max(0, Number(item.discountValue) || 0),
    discountAmountPaise: Math.max(0, Number(item.discountAmountPaise) || 0),
    finalUnitPricePaise: Math.max(0, Number(item.finalUnitPricePaise) || 0),
    lineTotalPaise: Math.max(0, Number(item.lineTotalPaise) || 0),
    createdAt: item.createdAt ? new Date(item.createdAt) : new Date(),
  };
}

function mapPgQuotationToDoc(row, maps) {
  const items = (row.items || []).map((item) => mapPgQuotationLine(item, maps));
  const computedGrandTotal = items.reduce((sum, item) => sum + item.lineTotalPaise, 0);
  const grandTotalPaise = Math.max(0, Number(row.grandTotalPaise) || 0);
  if (items.length > 0 && grandTotalPaise !== computedGrandTotal) {
    throw new Error(
      `Quotation "${row.referenceNumber}" grandTotalPaise (${grandTotalPaise}) != line sum (${computedGrandTotal})`,
    );
  }
  const sanitizeSnap = (raw) => {
    if (!raw || typeof raw !== 'object') return null;
    const out = { companyName: raw.companyName || 'ServiceDunia' };
    for (const k of ['tradingName', 'registeredAddress', 'contactEmail', 'contactPhone', 'websiteUrl', 'gstin', 'logoUrl', 'quotationTerms', 'bankDetails']) {
      if (raw[k] !== undefined) out[k] = raw[k];
    }
    return out;
  };
  const revisions = (row.revisions || []).map((rev) => ({
    legacyId: rev.legacyId,
    revisionNumber: Number(rev.revisionNumber) || 1,
    subtotalPaise: Math.max(0, Number(rev.subtotalPaise) || 0),
    discountTotalPaise: Math.max(0, Number(rev.discountTotalPaise) || 0),
    grandTotalPaise: Math.max(0, Number(rev.grandTotalPaise) || 0),
    itemsSnapshot: Array.isArray(rev.itemsSnapshot)
      ? rev.itemsSnapshot.map((snap) => {
          const pMatch = snap.productId ? maps.productByLegacyId.get(String(snap.productId)) : null;
          const vId = pMatch && snap.variantId ? pMatch.variantIdByLegacyId.get(String(snap.variantId)) || null : null;
          return { ...snap, productId: pMatch ? String(pMatch.productId) : null, variantId: vId ? String(vId) : null };
        })
      : [],
    companySnapshot: sanitizeSnap(rev.companySnapshot),
    customerAddressSnapshot: rev.customerAddressSnapshot || null,
    createdAt: rev.createdAt ? new Date(rev.createdAt) : new Date(),
  }));

  return {
    legacyId: row.legacyId,
    referenceNumber: row.referenceNumber,
    guestSessionId: row.guestSessionLegacyId
      ? maps.guestSessionIdByLegacyId.get(row.guestSessionLegacyId) || null
      : null,
    idempotencyKey: row.idempotencyKey || null,
    customerName: row.customerName,
    customerEmail: row.customerEmail || null,
    customerPhone: row.customerPhone || null,
    customerAddress: row.customerAddress || null,
    customerNotes: row.customerNotes || null,
    status: Object.values(QUOTE_STATUS).includes(row.status) ? row.status : QUOTE_STATUS.SUBMITTED,
    revisionNumber: Math.max(0, Number(row.revisionNumber) || 0),
    expectedResponseText: row.expectedResponseText || null,
    subtotalPaise: Math.max(0, Number(row.subtotalPaise) || 0),
    discountTotalPaise: Math.max(0, Number(row.discountTotalPaise) || 0),
    grandTotalPaise,
    companySnapshot: sanitizeSnap(row.companySnapshot),
    deliveryStatus: Object.values(QUOTE_DELIVERY_STATUS).includes(row.deliveryStatus)
      ? row.deliveryStatus
      : QUOTE_DELIVERY_STATUS.NOT_APPLICABLE,
    items,
    revisions,
  };
}

function reconcileMigrationTotals(snapshot, stats) {
  const sourceProducts = (snapshot.products || []).length;
  const sourceQuotations = (snapshot.quotations || []).length;
  const sourceGrandTotalPaise = (snapshot.quotations || []).reduce(
    (sum, q) => sum + (Number(q.grandTotalPaise) || 0),
    0,
  );
  const targetGrandTotalPaise = Number(stats.quotationGrandTotalPaise) || 0;
  const productAccounted = stats.productsCreated + stats.productsSkipped;
  const quotationAccounted = stats.quotationsCreated + stats.quotationsSkipped;
  return {
    matched:
      productAccounted === sourceProducts &&
      quotationAccounted === sourceQuotations &&
      targetGrandTotalPaise === sourceGrandTotalPaise,
    sourceProducts,
    targetProductsAccounted: productAccounted,
    sourceQuotations,
    targetQuotationsAccounted: quotationAccounted,
    sourceGrandTotalPaise,
    targetGrandTotalPaise,
  };
}

module.exports = {
  LOCAL_ASSET_URL_PATTERN,
  mapPgProductToDoc,
  mapPgQuotationToDoc,
  normalizeBrandSlugForMigration,
  normalizePgStatus,
  reconcileMigrationTotals,
};
