const {
  QUOTE_ITEM_PRICING_STATUS,
  QUOTE_ITEM_TYPE,
  QUOTE_STATUS,
  adminQuotationDetailSchema,
  guestQuotationDetailSchema,
} = require('@servicedunia/contracts');

const toIso = (val) => (val ? new Date(val).toISOString() : new Date().toISOString());

function toBaseLineItemDto(item) {
  return {
    id: String(item._id || item.id),
    productId: item.productId ? String(item.productId) : null,
    itemType: item.itemType || QUOTE_ITEM_TYPE.CATALOGUE,
    pricingStatus: item.pricingStatus || QUOTE_ITEM_PRICING_STATUS.QUOTED,
    productName: item.productName,
    productSlug: item.productSlug || '',
    variantId: item.variantId ? String(item.variantId) : null,
    variantModel: item.variantModel ?? null,
    ...(item.requestedSpecs != null ? { requestedSpecs: item.requestedSpecs } : {}),
    sku: item.sku ?? null,
    unit: item.unit || 'piece',
    quantity: item.quantity,
  };
}

function toQuotationItemDto(item) {
  return {
    ...toBaseLineItemDto(item),
    mrpPaise: item.mrpPaise ?? 0,
    offerPricePaise: item.offerPricePaise ?? 0,
    discountType: item.discountType,
    discountValue: item.discountValue ?? 0,
    discountAmountPaise: item.discountAmountPaise ?? 0,
    finalUnitPricePaise: item.finalUnitPricePaise ?? 0,
    lineTotalPaise: item.lineTotalPaise ?? 0,
  };
}

function toBaseQuotationHeader(doc) {
  return {
    id: String(doc._id),
    referenceNumber: doc.referenceNumber,
    customerName: doc.customerName,
    customerEmail: doc.customerEmail ?? null,
    customerPhone: doc.customerPhone ?? null,
    ...(doc.customerAddress ? { customerAddress: doc.customerAddress } : {}),
    customerNotes: doc.customerNotes ?? null,
    status: doc.status,
    revisionNumber: doc.revisionNumber ?? 0,
    ...(doc.expectedResponseText ? { expectedResponseText: doc.expectedResponseText } : {}),
  };
}

function buildAdminQuotationRaw(doc) {
  return {
    ...toBaseQuotationHeader(doc),
    deliveryStatus: doc.deliveryStatus,
    subtotalPaise: doc.subtotalPaise ?? 0,
    discountTotalPaise: doc.discountTotalPaise ?? 0,
    grandTotalPaise: doc.grandTotalPaise ?? 0,
    items: (doc.items || []).map(toQuotationItemDto),
    ...(Array.isArray(doc.revisions)
      ? {
          revisions: doc.revisions.map((rev) => ({
            id: String(rev._id || rev.id),
            revisionNumber: rev.revisionNumber,
            subtotalPaise: rev.subtotalPaise,
            discountTotalPaise: rev.discountTotalPaise,
            grandTotalPaise: rev.grandTotalPaise,
            itemsSnapshot: (rev.itemsSnapshot || []).map(toQuotationItemDto),
            ...(rev.customerAddressSnapshot ? { customerAddressSnapshot: rev.customerAddressSnapshot } : {}),
            createdAt: toIso(rev.createdAt),
          })),
        }
      : {}),
    ...(doc.companySnapshot ? { companySnapshot: doc.companySnapshot } : {}),
    createdAt: toIso(doc.createdAt),
    updatedAt: toIso(doc.updatedAt),
  };
}

function toAdminQuotationDetail(doc) {
  return adminQuotationDetailSchema.parse(buildAdminQuotationRaw(doc));
}

function toGuestQuotationDetail(doc) {
  const issued = doc.status === QUOTE_STATUS.ISSUED || doc.status === QUOTE_STATUS.DELIVERED;
  return guestQuotationDetailSchema.parse({
    ...toBaseQuotationHeader(doc),
    requestedItems: (doc.items || []).map(toBaseLineItemDto),
    issuedDocument: issued ? buildAdminQuotationRaw(doc) : null,
    createdAt: toIso(doc.createdAt),
    updatedAt: toIso(doc.updatedAt),
  });
}

module.exports = {
  toAdminQuotationDetail,
  toGuestQuotationDetail,
  toQuotationItemDto,
};
