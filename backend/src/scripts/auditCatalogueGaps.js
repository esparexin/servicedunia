require('dotenv').config();
const { connectDB, disconnectDB } = require('../config/db');
const { CONTENT_STATUS } = require('../constants');
const Category = require('../models/category.model');
const Service = require('../models/service.model');
const DeviceBrand = require('../models/deviceBrand.model');
const { buildLaunchCatalogPayload } = require('./seedLaunchCatalogue');

const APPROVED_CATEGORY_SLUGS = ['laptop-repair', 'desktop-repair', 'macbook-repair', 'data-recovery'];

function buildExpectedByCategory() {
  const { services } = buildLaunchCatalogPayload();
  const map = new Map(APPROVED_CATEGORY_SLUGS.map((slug) => [slug, []]));
  for (const svc of services) {
    if (map.has(svc.categorySlug)) map.get(svc.categorySlug).push(svc);
  }
  return map;
}

function summarizeCategoryAudit({ categories = [], services = [], brands = [] }) {
  const catBySlug = new Map(categories.map((c) => [c.slug, c]));
  const svcBySlug = new Map(services.map((s) => [s.slug, s]));
  const brandBySlug = new Map(brands.map((b) => [b.slug, b]));
  const expectedByCategory = buildExpectedByCategory();
  const report = { categories: {}, draftBrands: [], pendingMappingUpdates: [] };

  report.draftBrands = brands
    .filter((b) => b.publicStatus !== CONTENT_STATUS.PUBLISHED)
    .map((b) => ({ slug: b.slug, name: b.name, publicStatus: b.publicStatus }));

  for (const catSlug of APPROVED_CATEGORY_SLUGS) {
    const catDoc = catBySlug.get(catSlug);
    const expected = expectedByCategory.get(catSlug) || [];
    const entry = {
      categoryPresent: Boolean(catDoc),
      categoryStatus: catDoc?.status || 'MISSING',
      categoryNavVisible: catDoc ? catDoc.navVisible !== false : false,
      expectedCount: expected.length,
      publishedVisibleCount: 0,
      missingSlugs: [],
      unpublishedSlugs: [],
      navHiddenSlugs: [],
      missingMappings: [],
    };

    for (const exp of expected) {
      const doc = svcBySlug.get(exp.slug);
      if (!doc) {
        entry.missingSlugs.push(exp.slug);
        continue;
      }
      if (doc.status !== CONTENT_STATUS.PUBLISHED) {
        entry.unpublishedSlugs.push({ slug: exp.slug, status: doc.status || 'DRAFT' });
      } else if (doc.navVisible === false) {
        entry.navHiddenSlugs.push(exp.slug);
      } else if (catDoc?.status === CONTENT_STATUS.PUBLISHED) {
        entry.publishedVisibleCount += 1;
      }

      const gaps = {};
      if ((!doc.deviceTypes || doc.deviceTypes.length === 0) && exp.deviceTypes?.length) gaps.deviceTypes = exp.deviceTypes;
      if ((!doc.supportedBrands || doc.supportedBrands.length === 0) && exp.brandSlugs?.length) {
        const ids = exp.brandSlugs.map((s) => brandBySlug.get(s)?._id).filter(Boolean);
        if (ids.length > 0) gaps.supportedBrands = ids;
      }
      if ((!doc.supportedModelFamilies || doc.supportedModelFamilies.length === 0) && exp.supportedModelFamilies?.length) {
        gaps.supportedModelFamilies = exp.supportedModelFamilies;
      }
      if ((!doc.symptomKeys || doc.symptomKeys.length === 0) && exp.symptomKeys?.length) gaps.symptomKeys = exp.symptomKeys;

      if (Object.keys(gaps).length > 0) {
        entry.missingMappings.push({ slug: exp.slug, missingFields: Object.keys(gaps) });
        report.pendingMappingUpdates.push({ id: doc._id, slug: exp.slug, patch: gaps });
      }
    }
    report.categories[catSlug] = entry;
  }
  return report;
}

async function auditCatalogueGaps({ applyMissingMappings = false } = {}) {
  await connectDB();
  try {
    const [categories, services, brands] = await Promise.all([
      Category.find().select('name slug status navVisible').lean(),
      Service.find({ isDeleted: false }).select('slug title status navVisible deviceTypes supportedBrands supportedModelFamilies symptomKeys').lean(),
      DeviceBrand.find().select('_id name slug publicStatus').lean(),
    ]);
    const report = summarizeCategoryAudit({ categories, services, brands });
    let appliedMappings = 0;

    if (applyMissingMappings) {
      for (const item of report.pendingMappingUpdates) {
        await Service.findByIdAndUpdate(item.id, { $set: item.patch });
        appliedMappings += 1;
      }
    }
    return { dryRun: !applyMissingMappings, appliedMappings, ...report };
  } finally {
    await disconnectDB();
  }
}

if (require.main === module) {
  const apply = process.argv.includes('--apply-missing-mappings');
  auditCatalogueGaps({ applyMissingMappings: apply })
    .then((res) => {
      console.log(JSON.stringify(res, null, 2));
      process.exit(0);
    })
    .catch((err) => {
      console.error('Catalogue audit failed:', err.message);
      process.exit(1);
    });
}

module.exports = { APPROVED_CATEGORY_SLUGS, summarizeCategoryAudit, auditCatalogueGaps };
