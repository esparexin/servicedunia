require('dotenv').config({ path: require('node:path').resolve(__dirname, '../../.env') });
const { connectDB, disconnectDB } = require('../config/db');
const QuoteFormTemplate = require('../models/quoteFormTemplate.model');
const QuoteMasterAttribute = require('../models/quoteMasterAttribute.model');
const { resolveProductForm } = require('../services/quote/quoteFormTemplates.service');
const { flagProductsRequiringSpecReview } = require('../services/quote/quoteSpecReview.service');
const { triggerFrontendRevalidation } = require('../services/revalidation.service');
const masterData = require('./data/quoteMasterData.json');

const RECONCILE_ATTR_SLUGS = new Set([
  'camera-shape',
  'audio-support',
  'camera-connectivity',
  'lens-size',
  'max-resolution-supported',
  'storage-capacity',
  'network-device-type',
  'switch-management',
  'poe-budget-watts',
  'cable-length',
]);

const RECONCILE_TPL_SLUGS = new Set([
  'networking-equipment',
  'cctv-cameras',
  'dvr-nvr-xvr',
  'cctv-accessories-power-connectors',
  'storage-memory',
]);

function mapTemplateFields(tplSpec, attrIdBySlug) {
  return (tplSpec.fields || [])
    .map((f, idx) => {
      const attributeId = attrIdBySlug.get(f.attributeSlug);
      if (!attributeId) return null;
      return {
        attributeId,
        section: f.section === 'additional' ? 'additional' : 'essential',
        isRequired: Boolean(f.isRequired),
        sortOrder: f.sortOrder ?? idx,
        defaultValue: f.defaultValue ?? null,
        labelOverride: f.labelOverride || null,
        unitIdOverride: f.unitIdOverride || null,
        optionsOverride: f.optionsOverride ?? null,
        conditionalRuleOverride: f.conditionalRuleOverride ?? null,
        isVariantOption: Boolean(f.isVariantOption),
      };
    })
    .filter(Boolean);
}

/** Reconciles customer-friendly attribute options and PoE template overrides safely (dry-run by default). */
async function reconcileQuoteTemplates({
  apply = false,
  confirmApply = false,
  data = masterData,
  models = { QuoteMasterAttribute, QuoteFormTemplate },
  connect = connectDB,
  disconnect = disconnectDB,
} = {}) {
  if (apply && !confirmApply) {
    throw new Error('Live DB reconciliation requires both --apply and --confirm-apply');
  }

  const targetAttrs = (data.masterAttributes || []).filter((a) => RECONCILE_ATTR_SLUGS.has(a.slug));
  const targetTpls = (data.formTemplates || []).filter((t) => RECONCILE_TPL_SLUGS.has(t.slug));
  const summary = {
    mode: apply ? 'apply' : 'dry-run',
    attributesTargeted: targetAttrs.map((a) => a.slug),
    templatesTargeted: targetTpls.map((t) => t.slug),
    attributesUpdated: 0,
    templatesUpdated: 0,
    specReviewSummary: [],
  };

  if (!apply) return summary;

  await connect();
  try {
    const allAttrs = await models.QuoteMasterAttribute.find().select('_id slug').lean();
    const attrIdBySlug = new Map(allAttrs.map((a) => [a.slug, a._id]));

    for (const attr of targetAttrs) {
      const res = await models.QuoteMasterAttribute.updateOne(
        { slug: attr.slug },
        { $set: { options: attr.options || [], conditionalRule: attr.conditionalRule || null } },
      );
      if (res.modifiedCount > 0) summary.attributesUpdated += 1;
    }

    for (const tplSpec of targetTpls) {
      const existing = await models.QuoteFormTemplate.findOne({ slug: tplSpec.slug });
      if (!existing) continue;
      existing.fields = mapTemplateFields(tplSpec, attrIdBySlug);
      await existing.save();
      summary.templatesUpdated += 1;
      const review = await flagProductsRequiringSpecReview({
        categoryIds: existing.assignedCategoryIds || [],
        templateId: existing._id,
        resolveFormFn: resolveProductForm,
      });
      summary.specReviewSummary.push({ slug: tplSpec.slug, ...review });
    }
    if (summary.templatesUpdated > 0) triggerFrontendRevalidation(['/quote']);
    return summary;
  } finally {
    await disconnect();
  }
}

if (require.main === module) {
  const apply = process.argv.includes('--apply');
  const confirmApply = process.argv.includes('--confirm-apply');
  reconcileQuoteTemplates({ apply, confirmApply })
    .then((res) => {
      console.log(JSON.stringify(res, null, 2));
      process.exit(0);
    })
    .catch((err) => {
      console.error(err.message || err);
      process.exit(1);
    });
}

module.exports = { reconcileQuoteTemplates };
