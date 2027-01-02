const {
  QUOTE_REFERENCE_PREFIX,
  QUOTE_STATUS,
  customerEnquiryResponseSchema,
  guestProfileDtoSchema,
  guestQuotationListResponseSchema,
} = require('@servicedunia/contracts');
const { CONTENT_STATUS } = require('../../constants');
const QuoteGuestSession = require('../../models/quoteGuestSession.model');
const QuoteProduct = require('../../models/quoteProduct.model');
const Quotation = require('../../models/quotation.model');
const Setting = require('../../models/setting.model');
const { nextDocumentNumber } = require('../sequence.service');
const { getQuoteCompanySnapshot } = require('../setting.service');
const { toGuestQuotationDetail } = require('./quoteDto');
const { calculateQuotationLines, sumQuotedTotals } = require('./quotePricing.service');

function buildGuestProfileDto(session) {
  if (!session) return null;
  return guestProfileDtoSchema.parse({
    id: String(session._id),
    customerName: session.customerName ?? null,
    customerEmail: session.customerEmail ?? null,
    customerPhone: session.customerPhone ?? null,
    ...(session.customerAddress ? { customerAddress: session.customerAddress } : {}),
    expiresAt: new Date(session.expiresAt).toISOString(),
  });
}

async function submitGuestEnquiry(input, guestSession) {
  const cleanKey = input.idempotencyKey?.trim() || undefined;
  if (cleanKey) {
    const existing = await Quotation.findOne({ idempotencyKey: cleanKey }).lean();
    if (existing) {
      return {
        quotation: customerEnquiryResponseSchema.parse({
          id: String(existing._id),
          referenceNumber: existing.referenceNumber,
          status: existing.status === QUOTE_STATUS.ISSUED ? QUOTE_STATUS.ISSUED : QUOTE_STATUS.SUBMITTED,
          deliveryStatus: existing.deliveryStatus,
          ...(existing.expectedResponseText ? { expectedResponseText: existing.expectedResponseText } : {}),
          createdAt: new Date(existing.createdAt).toISOString(),
        }),
        isReplay: true,
      };
    }
  }

  const productIds = Array.from(
    new Set((input.items || []).filter((i) => i.itemType !== 'unlisted' && i.productId).map((i) => i.productId)),
  );
  const products =
    productIds.length > 0
      ? await QuoteProduct.find({ _id: { $in: productIds }, status: CONTENT_STATUS.PUBLISHED }).lean()
      : [];
  const productMap = new Map(products.map((p) => [String(p._id), p]));
  const lines = calculateQuotationLines(input.items, productMap);
  const totals = sumQuotedTotals(lines);

  const settingsDoc = await Setting.findOne().lean();
  const shouldAutoIssue = Boolean(settingsDoc?.quoteAutoIssue);
  const expectedResponseText = settingsDoc?.quoteResponseTimeframe?.trim() || undefined;
  const companySnapshot = await getQuoteCompanySnapshot();
  const referenceNumber = await nextDocumentNumber(QUOTE_REFERENCE_PREFIX, QUOTE_REFERENCE_PREFIX);

  const revisionNumber = shouldAutoIssue ? 1 : 0;
  const status = shouldAutoIssue ? QUOTE_STATUS.ISSUED : QUOTE_STATUS.SUBMITTED;
  const created = await Quotation.create({
    referenceNumber,
    ...(guestSession?._id ? { guestSessionId: guestSession._id } : {}),
    ...(cleanKey ? { idempotencyKey: cleanKey } : {}),
    customerName: input.customerName.trim(),
    ...(input.customerEmail?.trim() ? { customerEmail: input.customerEmail.trim() } : {}),
    ...(input.customerPhone?.trim() ? { customerPhone: input.customerPhone.trim() } : {}),
    ...(input.customerAddress ? { customerAddress: input.customerAddress } : {}),
    ...(input.customerNotes?.trim() ? { customerNotes: input.customerNotes.trim() } : {}),
    status,
    revisionNumber,
    ...(expectedResponseText ? { expectedResponseText } : {}),
    subtotalPaise: totals.subtotalPaise,
    discountTotalPaise: totals.discountTotalPaise,
    grandTotalPaise: totals.grandTotalPaise,
    companySnapshot,
    items: lines,
    revisions: shouldAutoIssue
      ? [
          {
            revisionNumber: 1,
            subtotalPaise: totals.subtotalPaise,
            discountTotalPaise: totals.discountTotalPaise,
            grandTotalPaise: totals.grandTotalPaise,
            itemsSnapshot: [],
            companySnapshot,
            ...(input.customerAddress ? { customerAddressSnapshot: input.customerAddress } : {}),
          },
        ]
      : [],
  });

  if (shouldAutoIssue && created.revisions.length === 1) {
    const detailed = created.items.map((item) => ({
      id: String(item._id),
      productId: item.productId ? String(item.productId) : null,
      itemType: item.itemType,
      pricingStatus: item.pricingStatus,
      productName: item.productName,
      productSlug: item.productSlug,
      variantId: item.variantId ? String(item.variantId) : null,
      variantModel: item.variantModel ?? null,
      ...(item.requestedSpecs ? { requestedSpecs: item.requestedSpecs } : {}),
      sku: item.sku ?? null,
      unit: item.unit,
      quantity: item.quantity,
      mrpPaise: item.mrpPaise,
      offerPricePaise: item.offerPricePaise,
      discountType: item.discountType,
      discountValue: item.discountValue,
      discountAmountPaise: item.discountAmountPaise,
      finalUnitPricePaise: item.finalUnitPricePaise,
      lineTotalPaise: item.lineTotalPaise,
    }));
    created.revisions[0].itemsSnapshot = detailed;
    await created.save();
  }

  return {
    quotation: customerEnquiryResponseSchema.parse({
      id: String(created._id),
      referenceNumber: created.referenceNumber,
      status: created.status,
      deliveryStatus: created.deliveryStatus,
      ...(created.expectedResponseText ? { expectedResponseText: created.expectedResponseText } : {}),
      createdAt: created.createdAt.toISOString(),
    }),
    isReplay: false,
  };
}

async function listGuestQuotations(guestSession) {
  if (!guestSession) return guestQuotationListResponseSchema.parse({ profile: null, quotations: [] });
  const rows = await Quotation.find({ guestSessionId: guestSession._id }).sort({ createdAt: -1 }).lean();
  return guestQuotationListResponseSchema.parse({
    profile: buildGuestProfileDto(guestSession),
    quotations: rows.map(toGuestQuotationDetail),
  });
}

async function findGuestQuotationById(guestSession, id) {
  const row = await Quotation.findOne({ _id: id, guestSessionId: guestSession._id }).lean();
  return row ? toGuestQuotationDetail(row) : null;
}

async function updateGuestProfile(guestSession, input) {
  const updates = {};
  if (input.customerName !== undefined) updates.customerName = input.customerName;
  if (input.customerEmail !== undefined) updates.customerEmail = input.customerEmail;
  if (input.customerPhone !== undefined) updates.customerPhone = input.customerPhone;
  if (input.customerAddress !== undefined) updates.customerAddress = input.customerAddress;
  const updated = await QuoteGuestSession.findByIdAndUpdate(
    guestSession._id,
    { $set: updates },
    { new: true },
  ).lean();
  return buildGuestProfileDto(updated);
}

async function updateGuestQuotationEmail(guestSession, id, email) {
  const row = await Quotation.findOneAndUpdate(
    { _id: id, guestSessionId: guestSession._id },
    { $set: { customerEmail: email } },
    { new: true },
  ).lean();
  return row ? toGuestQuotationDetail(row) : null;
}

module.exports = {
  buildGuestProfileDto,
  findGuestQuotationById,
  listGuestQuotations,
  submitGuestEnquiry,
  updateGuestProfile,
  updateGuestQuotationEmail,
};
