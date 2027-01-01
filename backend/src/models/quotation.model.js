const mongoose = require('mongoose');
const {
  PRICING_DISCOUNT_TYPES,
  QUOTE_DELIVERY_STATUS,
  QUOTE_ITEM_PRICING_STATUS,
  QUOTE_ITEM_TYPE,
  QUOTE_STATUS,
} = require('../constants');

const addressSnapshotSchema = new mongoose.Schema(
  {
    line1: { type: String, required: true, trim: true },
    line2: { type: String, default: null, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    postalCode: { type: String, required: true, trim: true },
    country: { type: String, default: 'India', trim: true },
    landmark: { type: String, default: null, trim: true },
  },
  { _id: false },
);

const quotationLineSchema = new mongoose.Schema(
  {
    legacyId: { type: String, trim: true },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'QuoteProduct', default: null },
    variantId: { type: mongoose.Schema.Types.ObjectId, default: null },
    itemType: { type: String, enum: Object.values(QUOTE_ITEM_TYPE), default: QUOTE_ITEM_TYPE.CATALOGUE },
    pricingStatus: {
      type: String,
      enum: Object.values(QUOTE_ITEM_PRICING_STATUS),
      default: QUOTE_ITEM_PRICING_STATUS.QUOTED,
    },
    productName: { type: String, required: true, trim: true },
    productSlug: { type: String, required: true, trim: true },
    variantModel: { type: String, default: null, trim: true },
    requestedSpecs: { type: String, default: null, trim: true },
    sku: { type: String, default: null, trim: true },
    unit: { type: String, default: 'piece', trim: true },
    quantity: { type: Number, required: true, min: 1 },
    mrpPaise: { type: Number, default: 0, min: 0 },
    offerPricePaise: { type: Number, default: 0, min: 0 },
    discountType: {
      type: String,
      enum: Object.values(PRICING_DISCOUNT_TYPES),
      default: PRICING_DISCOUNT_TYPES.NONE,
    },
    discountValue: { type: Number, default: 0, min: 0 },
    discountAmountPaise: { type: Number, default: 0, min: 0 },
    finalUnitPricePaise: { type: Number, default: 0, min: 0 },
    lineTotalPaise: { type: Number, default: 0, min: 0 },
  },
  { _id: true, timestamps: { createdAt: true, updatedAt: false } },
);

const quotationRevisionSchema = new mongoose.Schema(
  {
    legacyId: { type: String, trim: true },
    revisionNumber: { type: Number, required: true, min: 1 },
    subtotalPaise: { type: Number, default: 0, min: 0 },
    discountTotalPaise: { type: Number, default: 0, min: 0 },
    grandTotalPaise: { type: Number, default: 0, min: 0 },
    itemsSnapshot: { type: [mongoose.Schema.Types.Mixed], default: [] },
    companySnapshot: { type: mongoose.Schema.Types.Mixed, default: null },
    customerAddressSnapshot: { type: addressSnapshotSchema, default: null },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

const quotationSchema = new mongoose.Schema(
  {
    legacyId: { type: String, trim: true, sparse: true, unique: true },
    referenceNumber: { type: String, required: true, unique: true, trim: true },
    guestSessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'QuoteGuestSession',
      default: null,
      index: true,
    },
    idempotencyKey: { type: String, default: null, trim: true },
    customerName: { type: String, required: true, trim: true },
    customerEmail: { type: String, default: null, trim: true, lowercase: true },
    customerPhone: { type: String, default: null, trim: true },
    customerAddress: { type: addressSnapshotSchema, default: null },
    customerNotes: { type: String, default: null, trim: true },
    status: { type: String, enum: Object.values(QUOTE_STATUS), default: QUOTE_STATUS.SUBMITTED, index: true },
    revisionNumber: { type: Number, default: 0, min: 0 },
    expectedResponseText: { type: String, default: null, trim: true },
    subtotalPaise: { type: Number, default: 0, min: 0 },
    discountTotalPaise: { type: Number, default: 0, min: 0 },
    grandTotalPaise: { type: Number, default: 0, min: 0 },
    companySnapshot: { type: mongoose.Schema.Types.Mixed, default: null },
    deliveryStatus: {
      type: String,
      enum: Object.values(QUOTE_DELIVERY_STATUS),
      default: QUOTE_DELIVERY_STATUS.NOT_APPLICABLE,
    },
    items: { type: [quotationLineSchema], default: [] },
    revisions: { type: [quotationRevisionSchema], default: [] },
  },
  { timestamps: true, optimisticConcurrency: true },
);

quotationSchema.index(
  { idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } },
);
quotationSchema.index({ status: 1, createdAt: -1 });
quotationSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Quotation', quotationSchema);
