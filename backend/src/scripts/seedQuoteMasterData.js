require('dotenv').config({ path: require('node:path').resolve(__dirname, '../../.env') });
const { QUOTE_CANONICAL_BRANDS } = require('@servicedunia/contracts');
const { connectDB, disconnectDB } = require('../config/db');
const { CONTENT_STATUS, DEVICE_TYPES } = require('../constants');
const DeviceBrand = require('../models/deviceBrand.model');
const QuoteCategory = require('../models/quoteCategory.model');
const QuoteFormTemplate = require('../models/quoteFormTemplate.model');
const QuoteMasterAttribute = require('../models/quoteMasterAttribute.model');
const QuoteMasterUnit = require('../models/quoteMasterUnit.model');
const defaultMasterData = require('./data/quoteMasterData.json');

async function seedUnits(units, model, summary) {
  const unitIdBySlug = new Map();
  for (const unit of units) {
    const existing = await model.findOne({ slug: unit.slug }).select('_id legacyId');
    if (existing) {
      unitIdBySlug.set(unit.slug, existing._id);
      summary.unitsSkipped += 1;
      continue;
    }
    const created = await model.create({
      legacyId: unit.legacyId || undefined,
      name: unit.name,
      symbol: unit.symbol,
      slug: unit.slug,
    });
    unitIdBySlug.set(unit.slug, created._id);
    summary.unitsCreated += 1;
  }
  return unitIdBySlug;
}

async function seedAttributes(attributes, unitIdBySlug, model, summary) {
  const attrIdBySlug = new Map();
  for (const attr of attributes) {
    const existing = await model.findOne({ slug: attr.slug }).select('_id');
    if (existing) {
      attrIdBySlug.set(attr.slug, existing._id);
      summary.attributesSkipped += 1;
      continue;
    }
    const created = await model.create({
      legacyId: attr.legacyId || undefined,
      name: attr.name,
      slug: attr.slug,
      valueType: attr.valueType || 'text',
      unitId: attr.unitSlug ? unitIdBySlug.get(attr.unitSlug) || null : null,
      allowMultiple: Boolean(attr.allowMultiple),
      options: Array.isArray(attr.options) ? attr.options : [],
      conditionalRule: attr.conditionalRule || null,
      minValue: attr.minValue ?? null,
      maxValue: attr.maxValue ?? null,
      stepValue: attr.stepValue ?? null,
      validationRegex: attr.validationRegex || null,
      displayGroup: attr.displayGroup || null,
      isSearchable: attr.isSearchable !== false,
      isFilterable: attr.isFilterable !== false,
      isDisplayable: attr.isDisplayable !== false,
      schemaVersion: attr.schemaVersion || 1,
    });
    attrIdBySlug.set(attr.slug, created._id);
    summary.attributesCreated += 1;
  }
  return attrIdBySlug;
}

async function seedCategories(categories, attrIdBySlug, model, summary) {
  const catIdBySlug = new Map();
  for (const cat of categories) {
    const existing = await model.findOne({ slug: cat.slug }).select('_id parentId');
    if (existing) {
      catIdBySlug.set(cat.slug, existing._id);
      summary.categoriesSkipped += 1;
      continue;
    }
    const mappedAttributes = (cat.attributes || [])
      .map((entry) => {
        const attributeId = attrIdBySlug.get(entry.attributeSlug);
        return attributeId ? { attributeId, isRequired: Boolean(entry.isRequired), section: entry.section || 'essential', sortOrder: entry.sortOrder || 0 } : null;
      })
      .filter(Boolean);
    const created = await model.create({
      legacyId: cat.legacyId || undefined,
      name: cat.name,
      slug: cat.slug,
      parentId: null,
      description: cat.description || null,
      imageUrl: cat.imageUrl || null,
      displayOrder: cat.displayOrder || 0,
      ...(cat.inheritParentAttributes === false ? { inheritParentAttributes: false } : {}),
      ...(cat.specDefaults ? { specDefaults: cat.specDefaults } : {}),
      attributes: mappedAttributes,
      status: CONTENT_STATUS.DRAFT,
      slugLocked: false,
    });
    catIdBySlug.set(cat.slug, created._id);
    summary.categoriesCreated += 1;
  }
  for (const cat of categories) {
    if (!cat.parentSlug) continue;
    const childId = catIdBySlug.get(cat.slug);
    const parentId = catIdBySlug.get(cat.parentSlug);
    if (childId && parentId) {
      await model.updateOne({ _id: childId, parentId: null }, { $set: { parentId } });
    }
  }
  return catIdBySlug;
}

async function seedFormTemplates(templates, attrIdBySlug, unitIdBySlug, catIdBySlug, model, summary) {
  for (const tpl of templates) {
    const existing = await model.findOne({ slug: tpl.slug }).select('_id');
    if (existing) {
      summary.templatesSkipped += 1;
      continue;
    }
    const fields = (tpl.fields || [])
      .map((field) => {
        const attributeId = attrIdBySlug.get(field.attributeSlug);
        if (!attributeId) return null;
        return {
          attributeId,
          section: field.section === 'additional' ? 'additional' : 'essential',
          isRequired: Boolean(field.isRequired),
          sortOrder: field.sortOrder || 0,
          defaultValue: field.defaultValue ?? null,
          labelOverride: field.labelOverride || null,
          unitIdOverride: field.unitSlugOverride ? unitIdBySlug.get(field.unitSlugOverride) || null : null,
          optionsOverride: field.optionsOverride ?? null,
          conditionalRuleOverride: field.conditionalRuleOverride ?? null,
          isVariantOption: Boolean(field.isVariantOption),
        };
      })
      .filter(Boolean);
    const assignedCategoryIds = (tpl.assignedCategorySlugs || [])
      .map((slug) => catIdBySlug.get(slug))
      .filter(Boolean);
    await model.create({
      legacyId: tpl.legacyId || undefined,
      name: tpl.name,
      slug: tpl.slug,
      description: tpl.description || null,
      isActive: tpl.isActive !== false,
      schemaVersion: tpl.schemaVersion || 1,
      fields,
      assignedCategoryIds,
    });
    summary.templatesCreated += 1;
  }
}

async function ensureQuoteBrands(canonicalBrands, model, summary) {
  for (const brand of canonicalBrands) {
    const existing = await model.findOne({ slug: brand.slug }).select('_id deviceTypes aliases');
    if (existing) {
      await model.updateOne(
        { _id: existing._id },
        {
          $addToSet: {
            deviceTypes: DEVICE_TYPES.CCTV,
            aliases: { $each: [...brand.aliases] },
          },
        },
      );
      summary.brandsUpdated += 1;
      continue;
    }
    await model.create({
      name: brand.name,
      slug: brand.slug,
      deviceTypes: [DEVICE_TYPES.CCTV],
      aliases: [...brand.aliases],
      deskEnabled: false,
      publicStatus: CONTENT_STATUS.DRAFT,
      slugLocked: false,
    });
    summary.brandsCreated += 1;
  }
}

/**
 * Idempotently seeds SmartQuote global master data (units, attributes, categories,
 * form templates, and canonical CCTV brands) without mutating existing records' publication state.
 */
async function seedQuoteMasterData({
  dryRun = false,
  data = defaultMasterData,
  canonicalBrands = QUOTE_CANONICAL_BRANDS,
  models = {
    QuoteMasterUnit,
    QuoteMasterAttribute,
    QuoteCategory,
    QuoteFormTemplate,
    DeviceBrand,
  },
  connect = connectDB,
  disconnect = disconnectDB,
} = {}) {
  const summary = {
    dryRun,
    unitsPrepared: (data.masterUnits || []).length,
    attributesPrepared: (data.masterAttributes || []).length,
    categoriesPrepared: (data.categories || []).length,
    templatesPrepared: (data.formTemplates || []).length,
    brandsPrepared: canonicalBrands.length,
    unitsCreated: 0,
    unitsSkipped: 0,
    attributesCreated: 0,
    attributesSkipped: 0,
    categoriesCreated: 0,
    categoriesSkipped: 0,
    templatesCreated: 0,
    templatesSkipped: 0,
    brandsCreated: 0,
    brandsUpdated: 0,
  };
  if (dryRun) return summary;

  await connect();
  try {
    const unitMap = await seedUnits(data.masterUnits || [], models.QuoteMasterUnit, summary);
    const attrMap = await seedAttributes(data.masterAttributes || [], unitMap, models.QuoteMasterAttribute, summary);
    const catMap = await seedCategories(data.categories || [], attrMap, models.QuoteCategory, summary);
    const tplArgs = [data.formTemplates || [], attrMap, unitMap, catMap, models.QuoteFormTemplate, summary];
    await seedFormTemplates(...tplArgs);
    await ensureQuoteBrands(canonicalBrands, models.DeviceBrand, summary);
    return summary;
  } finally {
    await disconnect();
  }
}

if (require.main === module) {
  seedQuoteMasterData({ dryRun: process.argv.includes('--dry-run') })
    .then((result) => {
      console.log('Quote master data seed summary:', JSON.stringify(result));
      process.exit(0);
    })
    .catch((err) => {
      console.error('Quote master data seed failed:', err);
      process.exit(1);
    });
}

module.exports = { seedQuoteMasterData };
