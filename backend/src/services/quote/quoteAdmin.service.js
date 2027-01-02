const {
  ERROR_CODES,
  PRICING_DISCOUNT_TYPES,
  QUOTE_ITEM_PRICING_STATUS,
  QUOTE_STATUS,
  adminQuotationListResponseSchema,
  calculateQuotePricing,
  canTransitionQuotation,
  quotationMetricsResponseSchema,
} = require('@servicedunia/contracts');
const { AUDIT_ACTION_TYPES } = require('../../constants');
const Quotation = require('../../models/quotation.model');
const { escapeRegex } = require('../../utils/pagination');
const { getQuoteCompanySnapshot } = require('../setting.service');
const { toAdminQuotationDetail, toQuotationItemDto } = require('./quoteDto');
const { auditQuoteAction } = require('./quoteDtoHelpers');
const { sumQuotedTotals } = require('./quotePricing.service');

function domainErr(code, message, status = 409) {
  return Object.assign(new Error(message), { code, status });
}

function buildRevisionRecord(doc) {
  return {
    revisionNumber: Math.max(1, doc.revisionNumber || 1),
    subtotalPaise: doc.subtotalPaise,
    discountTotalPaise: doc.discountTotalPaise,
    grandTotalPaise: doc.grandTotalPaise,
    itemsSnapshot: (doc.items || []).map(toQuotationItemDto),
    ...(doc.companySnapshot ? { companySnapshot: doc.companySnapshot } : {}),
    ...(doc.customerAddress ? { customerAddressSnapshot: doc.customerAddress } : {}),
  };
}

async function listAdminQuotations(query = {}) {
  const filter = {};
  if (query.status) filter.status = query.status;
  if (query.q) {
    const safe = escapeRegex(query.q.trim());
    filter.$or = [
      { referenceNumber: { $regex: safe, $options: 'i' } },
      { customerName: { $regex: safe, $options: 'i' } },
      { customerPhone: { $regex: safe, $options: 'i' } },
      { customerEmail: { $regex: safe, $options: 'i' } },
    ];
  }
  const limit = Math.min(Number(query.limit) || 20, 100);
  const offset = Math.max(Number(query.offset) || 0, 0);
  const [rows, total] = await Promise.all([
    Quotation.find(filter).sort({ createdAt: -1 }).skip(offset).limit(limit).lean(),
    Quotation.countDocuments(filter),
  ]);
  return adminQuotationListResponseSchema.parse({
    items: rows.map(toAdminQuotationDetail),
    total,
  });
}

async function getAdminQuotationById(id) {
  const doc = await Quotation.findById(id).lean();
  return doc ? toAdminQuotationDetail(doc) : null;
}

async function getQuotationMetrics() {
  const [summaryAgg, freqAgg] = await Promise.all([
    Quotation.aggregate([
      {
        $group: {
          _id: null,
          totalRequestsReceived: { $sum: 1 },
          totalQuotationsGenerated: {
            $sum: {
              $cond: [{ $in: ['$status', [QUOTE_STATUS.ISSUED, QUOTE_STATUS.DELIVERED]] }, 1, 0],
            },
          },
          totalQuotationValuePaise: {
            $sum: {
              $cond: [{ $in: ['$status', [QUOTE_STATUS.ISSUED, QUOTE_STATUS.DELIVERED]] }, '$grandTotalPaise', 0],
            },
          },
        },
      },
    ]),
    Quotation.aggregate([
      { $unwind: '$items' },
      { $match: { 'items.productId': { $ne: null } } },
      {
        $group: {
          _id: '$items.productId',
          productName: { $first: '$items.productName' },
          quotationIds: { $addToSet: '$_id' },
          totalRequestedQuantity: { $sum: '$items.quantity' },
        },
      },
      {
        $project: {
          _id: 0,
          productId: { $toString: '$_id' },
          productName: 1,
          distinctRequestCount: { $size: '$quotationIds' },
          totalRequestedQuantity: 1,
        },
      },
      { $sort: { distinctRequestCount: -1, totalRequestedQuantity: -1 } },
      { $limit: 5 },
    ]),
  ]);

  const summary = summaryAgg[0] || {
    totalRequestsReceived: 0,
    totalQuotationsGenerated: 0,
    totalQuotationValuePaise: 0,
  };
  return quotationMetricsResponseSchema.parse({
    totalRequestsReceived: summary.totalRequestsReceived,
    totalQuotationsGenerated: summary.totalQuotationsGenerated,
    totalQuotationValuePaise: summary.totalQuotationValuePaise,
    frequentlyRequestedProducts: freqAgg,
  });
}

async function updateQuotationStatus(id, nextStatus, actor = null) {
  const doc = await Quotation.findById(id);
  if (!doc) return null;
  if (doc.status === nextStatus) return toAdminQuotationDetail(doc.toObject());
  if (!canTransitionQuotation(doc.status, nextStatus)) {
    throw domainErr(ERROR_CODES.CONFLICT, 'Quotation status transition is not allowed', 409);
  }
  const previousStatus = doc.status;
  doc.status = nextStatus;
  if (nextStatus === QUOTE_STATUS.ISSUED) {
    if (!doc.companySnapshot) doc.companySnapshot = await getQuoteCompanySnapshot();
    doc.revisionNumber = Math.max(1, doc.revisionNumber || 0);
    const alreadyRecorded = (doc.revisions || []).some((r) => r.revisionNumber === doc.revisionNumber);
    if (!alreadyRecorded) {
      doc.revisions.push(buildRevisionRecord(doc));
    }
  }
  await doc.save();
  await auditQuoteAction(actor, AUDIT_ACTION_TYPES.QUOTATION_STATUS_UPDATE, 'Quotation', String(doc._id), `Updated quotation ${doc.referenceNumber} (${previousStatus} -> ${nextStatus})`, { referenceNumber: doc.referenceNumber, previousStatus, nextStatus });
  return toAdminQuotationDetail(doc.toObject());
}

async function resolveQuotationItems(id, input, actor = null) {
  const doc = await Quotation.findById(id);
  if (!doc) return null;
  if (doc.status === QUOTE_STATUS.REJECTED) {
    throw domainErr(ERROR_CODES.CONFLICT, 'Rejected quotation cannot be priced', 409);
  }
  const itemById = new Map((doc.items || []).map((item) => [String(item._id), item]));
  for (const patch of input.items || []) {
    const target = itemById.get(String(patch.itemId));
    if (!target) {
      throw domainErr(ERROR_CODES.NOT_FOUND, `Item ${patch.itemId} not found`, 404);
    }
    if (target.pricingStatus !== QUOTE_ITEM_PRICING_STATUS.PRICE_AWAITED) {
      throw domainErr(ERROR_CODES.CONFLICT, 'Previously quoted or excluded items cannot be overwritten', 409);
    }
    if (patch.action === 'not_available') {
      target.pricingStatus = QUOTE_ITEM_PRICING_STATUS.NOT_AVAILABLE;
      target.mrpPaise = 0;
      target.offerPricePaise = 0;
      target.discountType = PRICING_DISCOUNT_TYPES.NONE;
      target.discountValue = 0;
      target.discountAmountPaise = 0;
      target.finalUnitPricePaise = 0;
      target.lineTotalPaise = 0;
      continue;
    }
    const offer = patch.offerPricePaise ?? 0;
    const mrp = patch.mrpPaise ?? offer;
    const calc = calculateQuotePricing({
      mrpPaise: mrp,
      offerPricePaise: offer,
      discountType: patch.discountType ?? PRICING_DISCOUNT_TYPES.NONE,
      discountValue: patch.discountValue ?? 0,
      quantity: target.quantity,
    });
    if (calc.finalUnitPricePaise <= 0) {
      throw domainErr(ERROR_CODES.VALIDATION_ERROR, 'Confirmed price must be greater than zero', 400);
    }
    target.pricingStatus = QUOTE_ITEM_PRICING_STATUS.QUOTED;
    target.mrpPaise = calc.mrpPaise;
    target.offerPricePaise = calc.offerPricePaise;
    target.discountType = calc.discountType;
    target.discountValue = calc.discountValue;
    target.discountAmountPaise = calc.discountAmountPaise;
    target.finalUnitPricePaise = calc.finalUnitPricePaise;
    target.lineTotalPaise = calc.lineTotalPaise;
  }

  const totals = sumQuotedTotals(doc.items);
  doc.subtotalPaise = totals.subtotalPaise;
  doc.discountTotalPaise = totals.discountTotalPaise;
  doc.grandTotalPaise = totals.grandTotalPaise;
  if (!doc.companySnapshot) doc.companySnapshot = await getQuoteCompanySnapshot();
  if (input.expectedResponseText !== undefined) {
    doc.expectedResponseText = input.expectedResponseText;
  }
  doc.revisionNumber = (doc.revisionNumber || 0) + 1;
  doc.status = doc.status === QUOTE_STATUS.DELIVERED ? QUOTE_STATUS.DELIVERED : QUOTE_STATUS.ISSUED;
  doc.revisions.push(buildRevisionRecord(doc));
  await doc.save();
  await auditQuoteAction(
    actor,
    AUDIT_ACTION_TYPES.QUOTATION_PRICE_RESOLVE,
    'Quotation',
    String(doc._id),
    `Resolved quotation ${doc.referenceNumber} revision ${doc.revisionNumber}`,
    {
      referenceNumber: doc.referenceNumber,
      revisionNumber: doc.revisionNumber,
      itemCount: (input.items || []).length,
    },
  );
  return toAdminQuotationDetail(doc.toObject());
}

module.exports = {
  getAdminQuotationById,
  getQuotationMetrics,
  listAdminQuotations,
  resolveQuotationItems,
  updateQuotationStatus,
};
