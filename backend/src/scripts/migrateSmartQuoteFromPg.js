require('dotenv').config({ path: require('node:path').resolve(__dirname, '../../.env') });
const fs = require('node:fs');
const path = require('node:path');
const { connectDB, disconnectDB } = require('../config/db');
const { CONTENT_STATUS, DEVICE_TYPES } = require('../constants');
const DeviceBrand = require('../models/deviceBrand.model');
const QuoteCategory = require('../models/quoteCategory.model');
const QuoteFormTemplate = require('../models/quoteFormTemplate.model');
const QuoteGuestSession = require('../models/quoteGuestSession.model');
const QuoteProduct = require('../models/quoteProduct.model');
const Quotation = require('../models/quotation.model');
const { seedQuoteMasterData } = require('./seedQuoteMasterData');
const {
  collectPublishableCategorySlugs,
  loadSnapshotFromPg,
  mapPgProductRelationships,
} = require('./migrateSmartQuotePgSource');
const {
  mapPgProductToDoc,
  mapPgQuotationToDoc,
  normalizeBrandSlugForMigration,
  normalizePgStatus,
  reconcileMigrationTotals,
} = require('./migrateSmartQuoteHelpers');

async function migrateSmartQuoteSnapshot({
  snapshot,
  execute = false,
  confirmExecute = false,
  models = {
    DeviceBrand,
    QuoteCategory,
    QuoteFormTemplate,
    QuoteGuestSession,
    QuoteProduct,
    Quotation,
  },
  connect = connectDB,
  disconnect = disconnectDB,
} = {}) {
  if (execute && !confirmExecute) {
    throw new Error('Refusing DB write without explicit --confirm-execute safety confirmation');
  }
  const warnings = [];
  const dryRun = !execute;
  const stats = {
    shopSlug: snapshot.shopSlug || null,
    dryRun,
    brandsCreated: 0,
    categoriesCreated: 0,
    guestSessionsCreated: 0,
    guestSessionsExpiredSkipped: 0,
    productsCreated: 0,
    productsSkipped: 0,
    quotationsCreated: 0,
    quotationsSkipped: 0,
    quotationGrandTotalPaise: 0,
  };

  if (dryRun) {
    const emptyMaps = {
      brandIdBySlug: new Map(),
      categoryIdBySlug: new Map(),
      templateIdBySlug: new Map(),
      productByLegacyId: new Map(),
      guestSessionIdByLegacyId: new Map(),
    };
    for (const p of snapshot.products || []) {
      const { warnings: pw } = mapPgProductToDoc(p, emptyMaps);
      warnings.push(...pw);
      stats.productsCreated += 1;
    }
    for (const q of snapshot.quotations || []) {
      const doc = mapPgQuotationToDoc(q, emptyMaps);
      stats.quotationsCreated += 1;
      stats.quotationGrandTotalPaise += doc.grandTotalPaise;
    }
    return { stats, warnings, reconciliation: reconcileMigrationTotals(snapshot, stats) };
  }

  await connect();
  try {
    await seedQuoteMasterData({ dryRun: false, connect: async () => {}, disconnect: async () => {} });
    const brandIdBySlug = new Map((await models.DeviceBrand.find().select('_id slug')).map((b) => [b.slug, b._id]));
    for (const b of snapshot.brands || []) {
      const targetSlug = normalizeBrandSlugForMigration(b);
      if (targetSlug && !brandIdBySlug.has(targetSlug)) {
        const created = await models.DeviceBrand.create({
          name: b.name,
          slug: targetSlug,
          deviceTypes: [DEVICE_TYPES.CCTV],
          aliases: Array.isArray(b.aliases) ? b.aliases : [],
          deskEnabled: false,
          publicStatus: normalizePgStatus('draft'),
        });
        brandIdBySlug.set(targetSlug, created._id);
        stats.brandsCreated += 1;
      }
    }

    const publishableSlugs = collectPublishableCategorySlugs(snapshot);
    const categoryIdBySlug = new Map((await models.QuoteCategory.find().select('_id slug')).map((c) => [c.slug, c._id]));
    for (const c of snapshot.categories || []) {
      const targetStatus = publishableSlugs.has(c.slug) ? CONTENT_STATUS.PUBLISHED : CONTENT_STATUS.DRAFT;
      if (!categoryIdBySlug.has(c.slug)) {
        const created = await models.QuoteCategory.create({
          legacyId: c.legacyId,
          name: c.name,
          slug: c.slug,
          parentId: null,
          description: c.description || null,
          imageUrl: c.imageUrl || null,
          displayOrder: c.displayOrder || 0,
          status: targetStatus,
          slugLocked: targetStatus !== CONTENT_STATUS.DRAFT,
        });
        categoryIdBySlug.set(c.slug, created._id);
        stats.categoriesCreated += 1;
      } else if (targetStatus === CONTENT_STATUS.PUBLISHED) {
        await models.QuoteCategory.updateOne(
          { slug: c.slug, status: CONTENT_STATUS.DRAFT },
          { $set: { status: CONTENT_STATUS.PUBLISHED, slugLocked: true } },
        );
      }
    }
    for (const c of snapshot.categories || []) {
      if (!c.parentSlug) continue;
      const childId = categoryIdBySlug.get(c.slug);
      const parentId = categoryIdBySlug.get(c.parentSlug);
      if (childId && parentId) {
        await models.QuoteCategory.updateOne({ _id: childId, parentId: null }, { $set: { parentId } });
      }
    }

    const templateIdBySlug = new Map(
      (await models.QuoteFormTemplate.find().select('_id slug')).map((t) => [t.slug, t._id]),
    );
    for (const assign of snapshot.categoryTemplateAssignments || []) {
      const catId = categoryIdBySlug.get(assign.categorySlug);
      const tplId = templateIdBySlug.get(assign.templateSlug);
      if (catId && tplId) {
        await models.QuoteFormTemplate.updateOne({ _id: tplId }, { $addToSet: { assignedCategoryIds: catId } });
      }
    }
    const guestSessionIdByLegacyId = new Map();
    const now = Date.now();
    for (const gs of snapshot.guestSessions || []) {
      if (new Date(gs.expiresAt).getTime() <= now) {
        stats.guestSessionsExpiredSkipped += 1;
        continue;
      }
      let doc = await models.QuoteGuestSession.findOne({ legacyId: gs.legacyId }).select('_id');
      if (!doc) {
        doc = await models.QuoteGuestSession.create(gs);
        stats.guestSessionsCreated += 1;
      }
      guestSessionIdByLegacyId.set(gs.legacyId, doc._id);
    }

    const productByLegacyId = new Map();
    const maps = { brandIdBySlug, categoryIdBySlug, templateIdBySlug, productByLegacyId, guestSessionIdByLegacyId };
    for (const p of snapshot.products || []) {
      let existing = await models.QuoteProduct.findOne({ legacyId: p.legacyId }).select('_id variants');
      if (!existing) {
        const mapped = mapPgProductToDoc(p, maps);
        warnings.push(...mapped.warnings);
        existing = await models.QuoteProduct.create(mapped.doc);
        stats.productsCreated += 1;
      } else {
        stats.productsSkipped += 1;
      }
      const variantMap = new Map();
      for (const v of existing.variants || []) {
        if (v.legacyId) variantMap.set(v.legacyId, v._id);
      }
      productByLegacyId.set(p.legacyId, { productId: existing._id, variantIdByLegacyId: variantMap });
    }
    for (const p of snapshot.products || []) {
      const sourceMatch = productByLegacyId.get(p.legacyId);
      const rels = sourceMatch ? mapPgProductRelationships(p, productByLegacyId) : [];
      if (rels.length > 0) {
        await models.QuoteProduct.updateOne(
          { _id: sourceMatch.productId, relationships: { $size: 0 } },
          { $set: { relationships: rels } },
        );
      }
    }

    for (const q of snapshot.quotations || []) {
      const existing = await models.Quotation.findOne({ referenceNumber: q.referenceNumber }).select('_id grandTotalPaise');
      if (existing) {
        stats.quotationsSkipped += 1;
        stats.quotationGrandTotalPaise += existing.grandTotalPaise;
        continue;
      }
      const created = await models.Quotation.create(mapPgQuotationToDoc(q, maps));
      stats.quotationsCreated += 1;
      stats.quotationGrandTotalPaise += created.grandTotalPaise;
    }

    return { stats, warnings, reconciliation: reconcileMigrationTotals(snapshot, stats) };
  } finally {
    await disconnect();
  }
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const execute = args.includes('--execute');
  const confirmExecute = args.includes('--confirm-execute');
  const sourceJsonArg = args.find((a) => a.startsWith('--source-json='));
  const shopArg = args.find((a) => a.startsWith('--shop-slug='));
  const shopSlug = shopArg ? shopArg.split('=')[1] : 'servicedunia';
  const snapshot = sourceJsonArg
    ? JSON.parse(fs.readFileSync(path.resolve(sourceJsonArg.split('=')[1]), 'utf8'))
    : loadSnapshotFromPg(process.env.SOURCE_DATABASE_URL, shopSlug);

  migrateSmartQuoteSnapshot({ snapshot, execute, confirmExecute })
    .then((result) => {
      console.log('SmartQuote migration result:', JSON.stringify(result));
      process.exit(result.reconciliation.matched ? 0 : 1);
    })
    .catch((err) => {
      console.error('SmartQuote migration failed:', err.message);
      process.exit(1);
    });
}

module.exports = { collectPublishableCategorySlugs, migrateSmartQuoteSnapshot };
