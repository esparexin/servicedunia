import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const QuoteCategory = require('../src/models/quoteCategory.model');
const QuoteFormTemplate = require('../src/models/quoteFormTemplate.model');
const QuoteGuestSession = require('../src/models/quoteGuestSession.model');
const QuoteImportBatch = require('../src/models/quoteImportBatch.model');
const QuoteImportRow = require('../src/models/quoteImportRow.model');
const QuoteMasterAttribute = require('../src/models/quoteMasterAttribute.model');
const QuoteMasterModel = require('../src/models/quoteMasterModel.model');
const QuoteMasterUnit = require('../src/models/quoteMasterUnit.model');
const QuoteProduct = require('../src/models/quoteProduct.model');
const Quotation = require('../src/models/quotation.model');
const Setting = require('../src/models/setting.model');
const quoteMasterData = require('../src/scripts/data/quoteMasterData.json');
const { seedQuoteMasterData } = require('../src/scripts/seedQuoteMasterData');
const { buildPgExportSql } = require('../src/scripts/migrateSmartQuotePgSource');
const { collectPublishableCategorySlugs, migrateSmartQuoteSnapshot } = require('../src/scripts/migrateSmartQuoteFromPg');
const {
  mapPgProductToDoc,
  mapPgQuotationToDoc,
  normalizeBrandSlugForMigration,
  normalizePgStatus,
  reconcileMigrationTotals,
} = require('../src/scripts/migrateSmartQuoteHelpers');

test('quoteMasterData.json contains expected SmartQuote global seed counts', () => {
  assert.equal(quoteMasterData.masterUnits.length, 20);
  assert.equal(quoteMasterData.masterAttributes.length, 83);
  assert.equal(quoteMasterData.categories.length, 38);
  assert.equal(quoteMasterData.formTemplates.length, 10);
});

test('seedQuoteMasterData dry-run reports prepared counts without DB access', async () => {
  const result = await seedQuoteMasterData({
    dryRun: true,
    connect: async () => {
      throw new Error('connect should not run in dry-run');
    },
  });
  assert.equal(result.dryRun, true);
  assert.equal(result.unitsPrepared, 20);
  assert.equal(result.attributesPrepared, 83);
  assert.equal(result.categoriesPrepared, 38);
  assert.equal(result.templatesPrepared, 10);
  assert.equal(result.brandsPrepared, 19);
});

test('QuoteProduct, QuoteCategory, and QuoteMasterAttribute enforce pre-validate invariants', async () => {
  const badProduct = new QuoteProduct({
    name: 'Invalid Offer Price Camera',
    slug: 'invalid-offer-price-camera',
    mrpPaise: 100000,
    offerPricePaise: 150000,
  });
  await assert.rejects(() => badProduct.validate(), /Base offer price cannot exceed base MRP/);

  const selfParentCat = new QuoteCategory({
    name: 'Self Parent',
    slug: 'self-parent',
  });
  selfParentCat.parentId = selfParentCat._id;
  await assert.rejects(() => selfParentCat.validate(), /Category cannot be its own parent/);

  const badAttr = new QuoteMasterAttribute({
    name: 'Broken Range',
    slug: 'broken-range',
    valueType: 'number',
    minValue: 100,
    maxValue: 10,
  });
  await assert.rejects(() => badAttr.validate(), /minValue cannot exceed maxValue/);

  const setting = new Setting();
  assert.equal(setting.quoteAutoIssue, false);
  assert.equal(setting.quoteResponseTimeframe, '');
});

test('Quotation and QuoteProduct models construct valid embedded documents', async () => {
  const q = new Quotation({
    referenceNumber: 'QT-0001',
    customerName: 'Asha Rao',
    status: 'submitted',
    subtotalPaise: 500000,
    discountTotalPaise: 50000,
    grandTotalPaise: 450000,
    items: [
      {
        productName: '2MP Dome Camera',
        productSlug: '2mp-dome-camera',
        quantity: 2,
        mrpPaise: 250000,
        offerPricePaise: 225000,
        finalUnitPricePaise: 225000,
        lineTotalPaise: 450000,
      },
    ],
  });
  await q.validate();

  const p = new QuoteProduct({
    name: '2MP Dome Camera',
    slug: '2mp-dome-camera',
    mrpPaise: 250000,
    offerPricePaise: 225000,
    variants: [{ sku: 'CAM-2MP', mrpPaise: 260000, offerPricePaise: 230000 }],
  });
  await p.validate();

  const unit = new QuoteMasterUnit({ name: 'Megapixel', symbol: 'MP', slug: 'mp' });
  const masterModel = new QuoteMasterModel({ name: 'DS-2CD1023', slug: 'ds-2cd1023' });
  const template = new QuoteFormTemplate({
    name: 'CCTV Camera',
    slug: 'cctv-camera',
    fields: [{ attributeId: unit._id, section: 'essential' }],
  });
  const guestSession = new QuoteGuestSession({
    sessionTokenHash: 'abc123hash',
    expiresAt: new Date(Date.now() + 86400000),
  });
  const batch = new QuoteImportBatch({ mode: 'create_only', fileName: 'catalogue.csv' });
  const row = new QuoteImportRow({ batchId: batch._id, rowNumber: 1, rawData: { name: 'Cam' } });
  await Promise.all([
    unit.validate(),
    masterModel.validate(),
    template.validate(),
    guestSession.validate(),
    batch.validate(),
    row.validate(),
  ]);
});

test('PG migration helpers map statuses, brands, local URL warnings, and reconcile totals', async () => {
  assert.equal(normalizePgStatus('published'), 'PUBLISHED');
  assert.equal(normalizePgStatus('draft'), 'DRAFT');
  assert.equal(normalizePgStatus('archived'), 'ARCHIVED');
  assert.equal(normalizeBrandSlugForMigration({ name: 'CP Plus', slug: 'cpplus' }), 'cp-plus');
  assert.equal(normalizeBrandSlugForMigration({ name: 'Godrej Security Solutions', slug: 'godrej-security-solutions' }), 'godrej');
  assert.equal(normalizeBrandSlugForMigration({ name: 'Bosch', slug: 'bosch' }), 'bosch');

  const snapshot = {
    shopSlug: 'servicedunia',
    products: [
      {
        legacyId: '11111111-1111-1111-1111-111111111111',
        name: 'Dome Camera',
        slug: 'dome-camera',
        status: 'published',
        mrpPaise: 200000,
        offerPricePaise: 180000,
        brand: { name: 'CP Plus', slug: 'cpplus' },
        categorySlugs: ['cctv-cameras'],
        images: [{ url: 'http://127.0.0.1:3000/api/media/demo.jpg', sortOrder: 0, isPrimary: true }],
      },
    ],
    quotations: [
      {
        legacyId: '22222222-2222-2222-2222-222222222222',
        referenceNumber: 'ENQ-001',
        customerName: 'Test Customer',
        status: 'submitted',
        subtotalPaise: 180000,
        discountTotalPaise: 0,
        grandTotalPaise: 180000,
        items: [
          {
            legacyId: '33333333-3333-3333-3333-333333333333',
            productName: 'Dome Camera',
            productSlug: 'dome-camera',
            quantity: 1,
            mrpPaise: 200000,
            offerPricePaise: 180000,
            finalUnitPricePaise: 180000,
            lineTotalPaise: 180000,
          },
        ],
      },
    ],
  };

  const result = await migrateSmartQuoteSnapshot({ snapshot, execute: false });
  assert.equal(result.reconciliation.matched, true);
  assert.equal(result.warnings.length, 1);
  assert.match(result.warnings[0], /127\.0\.0\.1/);

  await assert.rejects(
    () => migrateSmartQuoteSnapshot({ snapshot, execute: true, confirmExecute: false }),
    /--confirm-execute/,
  );

  const emptyMaps = {
    brandIdBySlug: new Map(),
    categoryIdBySlug: new Map(),
    templateIdBySlug: new Map(),
    productByLegacyId: new Map(),
    guestSessionIdByLegacyId: new Map(),
  };
  const productDoc = mapPgProductToDoc(snapshot.products[0], emptyMaps).doc;
  assert.equal(productDoc.status, 'PUBLISHED');
  assert.equal(productDoc.slugLocked, true);
  const quoteDoc = mapPgQuotationToDoc(snapshot.quotations[0], emptyMaps);
  assert.equal(quoteDoc.grandTotalPaise, 180000);
  const rec = reconcileMigrationTotals(snapshot, {
    productsCreated: 1,
    productsSkipped: 0,
    quotationsCreated: 1,
    quotationsSkipped: 0,
    quotationGrandTotalPaise: 180000,
  });
  assert.equal(rec.matched, true);

  const exportSql = buildPgExportSql('servicedunia');
  assert.match(exportSql, /c\.shop_id IS NULL/);
  assert.match(exportSql, /categoryTemplateAssignments/);
  assert.match(exportSql, /product_relationships/);

  const publishable = collectPublishableCategorySlugs({
    categories: [
      { slug: 'cctv-cameras', parentSlug: null, status: 'active' },
      { slug: 'dome-cameras', parentSlug: 'cctv-cameras', status: 'active' },
      { slug: 'printers', parentSlug: null, status: 'active' },
    ],
    products: [
      { status: 'published', categorySlugs: ['dome-cameras'] },
      { status: 'draft', categorySlugs: ['printers'] },
    ],
  });
  assert.deepEqual([...publishable].sort(), ['cctv-cameras', 'dome-cameras']);
});
