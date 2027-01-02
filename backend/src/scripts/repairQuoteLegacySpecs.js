require('dotenv').config({ path: require('node:path').resolve(__dirname, '../../.env') });
const {
  cleanSpecificationsForSave,
  normalizeWarrantyForSave,
  parseWarrantyDuration,
} = require('@servicedunia/contracts');
const { connectDB, disconnectDB } = require('../config/db');
const QuoteProduct = require('../models/quoteProduct.model');
const { resolveProductForm } = require('../services/quote/quoteFormTemplates.service');

const UNSET_KEYS = ['templateId', 'modelId', 'unitId', 'mpn', 'barcode', 'gtin'];

/**
 * Computes idempotent, reversible specification and nullish-field repairs for legacy QuoteProducts.
 * Never invents missing manufacturer specifications or mutates publication status/slugs.
 */
async function buildLegacySpecRepairPlan(products, resolveForm = resolveProductForm) {
  const updates = [];
  const pendingOwnerVerification = [];

  for (const doc of products) {
    const specs = doc.specifications && typeof doc.specifications === 'object' ? { ...doc.specifications } : {};
    const { fields } = await resolveForm({
      categoryIds: (doc.categoryIds || []).map(String),
      templateId: doc.templateId ? String(doc.templateId) : null,
    });
    const setFields = {};
    const unsetFields = {};
    const specDiff = [];

    if (typeof specs.warranty === 'string') {
      const rawWarranty = specs.warranty;
      if (rawWarranty.trim() === '1') {
        specs.warranty = '1 year';
        specDiff.push({ field: 'specifications.warranty', before: rawWarranty, after: '1 year', reason: 'Canonical 12-month/1-year representation for ambiguous "1"' });
      } else if (!parseWarrantyDuration(rawWarranty)) {
        delete specs.warranty;
        specDiff.push({ field: 'specifications.warranty', before: rawWarranty, after: undefined, reason: 'Unset invalid non-duration warranty value' });
      } else {
        const normalized = normalizeWarrantyForSave(rawWarranty);
        if (normalized !== rawWarranty) {
          specs.warranty = normalized;
          specDiff.push({ field: 'specifications.warranty', before: rawWarranty, after: normalized, reason: 'Normalize to canonical duration format' });
        }
      }
    }

    const cleaned = cleanSpecificationsForSave(specs, fields);
    for (const key of new Set([...Object.keys(specs), ...Object.keys(cleaned)])) {
      if (key === 'warranty') continue;
      if (JSON.stringify(specs[key]) !== JSON.stringify(cleaned[key])) {
        specDiff.push({ field: `specifications.${key}`, before: specs[key], after: cleaned[key], reason: 'Normalize to canonical attribute option/trim' });
      }
    }

    if (specDiff.length > 0) setFields.specifications = cleaned;
    for (const key of UNSET_KEYS) {
      if (doc[key] === null) {
        unsetFields[key] = 1;
      }
    }

    if (doc.slug === 'cp-unc-be51e-vmd-q-5mp-network-box-camera') {
      if (cleaned.resolution === '4mp' || cleaned['camera-shape'] === 'dome') {
        pendingOwnerVerification.push({
          id: String(doc._id),
          slug: doc.slug,
          checks: ['Confirm resolution ("5mp" vs "4mp")', 'Confirm camera-shape ("box" vs "dome") and category', 'Supply verified warranty if applicable'],
        });
      }
    }
    if (doc.slug === 'cp-plus-2-4mp-full-colour-hd-dome-camera-20-m-range-built-in-mic-code-cp-gpc-da24pl2c-se') {
      if (cleaned['audio-support'] === 'none') {
        pendingOwnerVerification.push({
          id: String(doc._id),
          slug: doc.slug,
          checks: ['Confirm audio-support ("built-in-mic" vs "none") against physical unit'],
        });
      }
    }

    if (Object.keys(setFields).length > 0 || Object.keys(unsetFields).length > 0) {
      updates.push({ id: String(doc._id), slug: doc.slug, name: doc.name, specDiff, setFields, unsetFields });
    }
  }
  return { updates, pendingOwnerVerification };
}

async function repairQuoteLegacySpecs({
  apply = false,
  confirmApply = false,
  connect = connectDB,
  disconnect = disconnectDB,
  models = { QuoteProduct },
  resolveForm = resolveProductForm,
} = {}) {
  if (apply && !confirmApply) {
    throw new Error('Refusing QuoteProduct repair write without --confirm-apply');
  }
  await connect();
  try {
    const products = await models.QuoteProduct.find({ isDeleted: { $in: [false, true] } }).lean();
    const { updates, pendingOwnerVerification } = await buildLegacySpecRepairPlan(products, resolveForm);
    let modifiedCount = 0;

    if (apply) {
      for (const item of updates) {
        const updateOp = {
          ...(Object.keys(item.setFields).length > 0 ? { $set: item.setFields } : {}),
          ...(Object.keys(item.unsetFields).length > 0 ? { $unset: item.unsetFields } : {}),
        };
        const res = await models.QuoteProduct.updateOne({ _id: item.id }, updateOp);
        modifiedCount += res.modifiedCount || 0;
      }
    }

    return { dryRun: !apply, scannedCount: products.length, plannedUpdatesCount: updates.length, modifiedCount, updates, pendingOwnerVerification };
  } finally {
    await disconnect();
  }
}

if (require.main === module) {
  const apply = process.argv.includes('--apply');
  const confirmApply = process.argv.includes('--confirm-apply');
  repairQuoteLegacySpecs({ apply, confirmApply })
    .then((res) => {
      console.log(JSON.stringify(res, null, 2));
      process.exit(0);
    })
    .catch((err) => {
      console.error('Legacy quote spec repair failed:', err.message);
      process.exit(1);
    });
}

module.exports = { buildLegacySpecRepairPlan, repairQuoteLegacySpecs };
