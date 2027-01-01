const { QUOTE_ITEM_PRICING_STATUS, QUOTE_ITEM_TYPE, QUOTE_STATUS } = require('@servicedunia/contracts');

const toIso = (val) => (val ? new Date(val).toISOString() : new Date().toISOString());

function toBaseLineItemDto(item) {
  return {
    id: String(item._id),
    productId: item.productId ? String(item.productId) : null,
    itemType: item.itemType || QUOTE_ITEM_TYPE.CATALOGUE,
    pricingStatus: item.pricingStatus || QUOTE_ITEM_PRICING_STATUS.QUOTED,
    productName: item.productName,
    productSlug: item.productSlug,
    variantId: item.variantId ? String(item.variantId) : null,
    variantModel: item.variantModel ?? null,
    requestedSpecs: item.requestedSpecs ?? null,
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

function toAdminQuotationDetail(doc) {
  return {
    id: String(doc._id),
    referenceNumber: doc.referenceNumber,
    customerName: doc.customerName,
    customerEmail: doc.customerEmail ?? null,
    customerPhone: doc.customerPhone ?? null,
    customerAddress: doc.customerAddress ?? null,
    customerNotes: doc.customerNotes ?? null,
    status: doc.status,
    revisionNumber: doc.revisionNumber ?? 0,
    expectedResponseText: doc.expectedResponseText ?? null,
    deliveryStatus: doc.deliveryStatus,
    subtotalPaise: doc.subtotalPaise ?? 0,
    discountTotalPaise: doc.discountTotalPaise ?? 0,
    grandTotalPaise: doc.grandTotalPaise ?? 0,
    items: (doc.items || []).map(toQuotationItemDto),
    ...(Array.isArray(doc.revisions)
      ? {
          revisions: doc.revisions.map((rev) => ({
            id: String(rev._id),
            revisionNumber: rev.revisionNumber,
            subtotalPaise: rev.subtotalPaise,
            discountTotalPaise: rev.discountTotalPaise,
            grandTotalPaise: rev.grandTotalPaise,
            itemsSnapshot: rev.itemsSnapshot || [],
            customerAddressSnapshot: rev.customerAddressSnapshot ?? null,
            createdAt: toIso(rev.createdAt),
          })),
        }
      : {}),
    companySnapshot: doc.companySnapshot ?? null,
    createdAt: toIso(doc.createdAt),
    updatedAt: toIso(doc.updatedAt),
  };
}

function toGuestQuotationDetail(doc) {
  const issued = doc.status === QUOTE_STATUS.ISSUED || doc.status === QUOTE_STATUS.DELIVERED;
  return {
    id: String(doc._id),
    referenceNumber: doc.referenceNumber,
    customerName: doc.customerName,
    customerEmail: doc.customerEmail ?? null,
    customerPhone: doc.customerPhone ?? null,
    customerAddress: doc.customerAddress ?? null,
    customerNotes: doc.customerNotes ?? null,
    status: doc.status,
    revisionNumber: doc.revisionNumber ?? 0,
    expectedResponseText: doc.expectedResponseText ?? null,
    requestedItems: (doc.items || []).map(toBaseLineItemDto),
    issuedDocument: issued ? toAdminQuotationDetail(doc) : null,
    createdAt: toIso(doc.createdAt),
    updatedAt: toIso(doc.updatedAt),
  };
}

module.exports = {
  toAdminQuotationDetail,
  toGuestQuotationDetail,
  toQuotationItemDto,
};
