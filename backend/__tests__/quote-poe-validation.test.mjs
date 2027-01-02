import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const {
  cleanSpecificationsForSave,
  evaluateQuoteCctvCompatibility,
  isFieldVisiblySatisfied,
  toResolvedFieldFromTemplate,
  validateSpecificationsAgainstFields,
} = require('@servicedunia/contracts');
const masterData = require('../src/scripts/data/quoteMasterData.json');
const { reconcileQuoteTemplates } = require('../src/scripts/reconcileQuoteTemplates');

function resolveTemplateFieldsFromSeed(tplSlug) {
  const attrBySlug = new Map(masterData.masterAttributes.map((a, idx) => [a.slug, { ...a, id: `attr-${idx}` }]));
  const unitSymbols = new Map(masterData.masterUnits.map((u) => [u.slug, u.symbol]));
  const tpl = masterData.formTemplates.find((t) => t.slug === tplSlug);
  return tpl.fields.map((f, idx) => {
    const attr = attrBySlug.get(f.attributeSlug);
    return toResolvedFieldFromTemplate(
      {
        id: `fld-${idx}`,
        templateId: tplSlug,
        attributeId: attr.id,
        section: f.section,
        isRequired: Boolean(f.isRequired),
        sortOrder: f.sortOrder ?? idx,
        defaultValue: f.defaultValue ?? null,
        labelOverride: f.labelOverride ?? null,
        unitIdOverride: f.unitSlugOverride ?? null,
        optionsOverride: f.optionsOverride ?? null,
        conditionalRuleOverride: f.conditionalRuleOverride ?? null,
        isVariantOption: Boolean(f.isVariantOption),
        attribute: {
          id: attr.id,
          name: attr.name,
          slug: attr.slug,
          valueType: attr.valueType,
          unitId: attr.unitSlug ?? null,
          allowMultiple: Boolean(attr.allowMultiple),
          options: attr.options || [],
          conditionalRule: attr.conditionalRule ?? null,
          minValue: attr.minValue ?? undefined,
          maxValue: attr.maxValue ?? undefined,
          stepValue: attr.stepValue ?? undefined,
          validationRegex: attr.validationRegex ?? undefined,
          displayGroup: attr.displayGroup ?? undefined,
          isSearchable: attr.isSearchable !== false,
          isFilterable: attr.isFilterable !== false,
          isDisplayable: attr.isDisplayable !== false,
          schemaVersion: attr.schemaVersion ?? 1,
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      },
      unitSymbols,
      null,
    );
  });
}

test('networking-equipment preserves poe-ports for PoE switches/injectors while hiding them on plain switches', () => {
  const fields = resolveTemplateFieldsFromSeed('networking-equipment');
  const bySlug = new Map(fields.map((f) => [f.slug, f]));

  const poeSpecs = { 'network-device-type': 'poe-switch', 'port-speed': '100m', 'port-count': 6, 'poe-ports': 4, 'uplink-ports': 2, 'poe-budget-watts': 65 };
  assert.equal(isFieldVisiblySatisfied(bySlug.get('poe-ports'), bySlug, poeSpecs), true);
  assert.equal(isFieldVisiblySatisfied(bySlug.get('poe-budget-watts'), bySlug, poeSpecs), true);
  const cleanedPoe = cleanSpecificationsForSave(poeSpecs, fields);
  assert.equal(cleanedPoe['poe-ports'], 4);
  assert.equal(cleanedPoe['poe-budget-watts'], 65);
  assert.equal(validateSpecificationsAgainstFields(fields, cleanedPoe, { enforceRequired: true }), null);

  const plainSwitchSpecs = { 'network-device-type': 'switch', 'port-speed': '1g', 'port-count': 8, 'uplink-ports': 0, 'poe-ports': 4 };
  assert.equal(isFieldVisiblySatisfied(bySlug.get('poe-ports'), bySlug, plainSwitchSpecs), false);
  assert.equal(isFieldVisiblySatisfied(bySlug.get('poe-budget-watts'), bySlug, plainSwitchSpecs), false);
  const cleanedPlain = cleanSpecificationsForSave(plainSwitchSpecs, fields);
  assert.equal(cleanedPlain['poe-ports'], undefined);
});

test('dvr-nvr-xvr retains exact recorder-type poe-ports isolation', () => {
  const dvrFields = resolveTemplateFieldsFromSeed('dvr-nvr-xvr');
  const dvrBySlug = new Map(dvrFields.map((f) => [f.slug, f]));
  assert.equal(dvrBySlug.has('storage-capacity'), false);
  assert.equal(isFieldVisiblySatisfied(dvrBySlug.get('poe-ports'), dvrBySlug, { 'recorder-type': 'nvr' }), true);
  assert.equal(isFieldVisiblySatisfied(dvrBySlug.get('poe-ports'), dvrBySlug, { 'recorder-type': 'dvr' }), false);
  assert.equal(isFieldVisiblySatisfied(dvrBySlug.get('poe-ports'), dvrBySlug, { 'recorder-type': 'xvr' }), false);

  const camFields = resolveTemplateFieldsFromSeed('cctv-cameras');
  const camBySlug = new Map(camFields.map((f) => [f.slug, f]));
  assert.equal(camBySlug.get('recorder-compatibility')?.isRequired, false);
  assert.equal(camBySlug.get('optical-zoom')?.section, 'essential');
  assert.equal(isFieldVisiblySatisfied(camBySlug.get('wifi-band'), camBySlug, { 'camera-connectivity': ['wi-fi-lan'] }), true);

  const storeFields = resolveTemplateFieldsFromSeed('storage-memory');
  const storeBySlug = new Map(storeFields.map((f) => [f.slug, f]));
  assert.equal(isFieldVisiblySatisfied(storeBySlug.get('speed-class'), storeBySlug, { 'storage-form-factor': '3-5-inch' }), false);
  assert.equal(isFieldVisiblySatisfied(storeBySlug.get('speed-class'), storeBySlug, { 'storage-form-factor': 'microsd' }), true);
});

test('SMPS and CCTV accessories expose wattage and size attributes and compatibility recognizes poe-switch', () => {
  const accFields = resolveTemplateFieldsFromSeed('cctv-accessories');
  const bySlug = new Map(accFields.map((f) => [f.slug, f]));
  assert.equal(isFieldVisiblySatisfied(bySlug.get('wattage'), bySlug, { 'cctv-accessory-type': 'smps' }), true);
  assert.equal(isFieldVisiblySatisfied(bySlug.get('dimensions-size'), bySlug, { 'cctv-accessory-type': 'rack' }), true);
  assert.equal(isFieldVisiblySatisfied(bySlug.get('connector-type'), bySlug, { 'cctv-accessory-type': 'smps' }), false);
  assert.equal(isFieldVisiblySatisfied(bySlug.get('cable-length'), bySlug, { 'cctv-accessory-type': 'smps' }), false);

  const report = evaluateQuoteCctvCompatibility([
    { name: 'IP Camera 4MP', quantity: 4, categorySlugs: ['bullet-cameras'], specifications: { 'camera-technology': 'ip', 'camera-connectivity': ['ethernet-ip'], 'power-supply': ['poe'], resolution: '4mp' } },
    { name: 'NVR 8Ch', quantity: 1, categorySlugs: ['nvr-recorders'], specifications: { 'recorder-type': 'nvr', channels: 8, 'max-resolution-supported': '8mp-4k', 'sata-hdd-bays': 1 } },
    { name: 'PoE Switch 6P', quantity: 1, categorySlugs: ['poe-switches'], specifications: { 'network-device-type': 'poe-switch', 'port-count': 6, 'poe-ports': 4, 'poe-budget-watts': 65 } },
  ]);
  assert.equal(report.metrics.totalPoePorts, 4);
  assert.equal(report.checks.some((c) => /poe.*required|more poe/i.test(c.title + ' ' + c.detail) && c.level !== 'ok'), false);
});

test('reconcileQuoteTemplates refuses live apply without --confirm-apply and succeeds cleanly in dry-run', async () => {
  await assert.rejects(() => reconcileQuoteTemplates({ apply: true, confirmApply: false }), /--confirm-apply/);
  const dry = await reconcileQuoteTemplates({
    apply: false,
    connect: async () => { throw new Error('dry-run should not connect'); },
  });
  assert.equal(dry.mode, 'dry-run');
  assert.equal(dry.attributesTargeted.length, 17);
  assert.equal(dry.templatesTargeted.length, 5);
  assert.ok(dry.categoriesTargeted.includes('smps-power-supplies'));
  assert.ok(dry.categoriesTargeted.includes('rj45-connectors'));
  assert.ok(dry.templatesTargeted.includes('cctv-accessories'));
  assert.ok(dry.templatesTargeted.includes('networking-equipment'));
});

test('resolveProductForm applies subcategory inheritance boundaries and category specDefaults dynamically', async () => {
  const QuoteCategory = require('../src/models/quoteCategory.model');
  const QuoteFormTemplate = require('../src/models/quoteFormTemplate.model');
  const QuoteMasterAttribute = require('../src/models/quoteMasterAttribute.model');
  const QuoteMasterUnit = require('../src/models/quoteMasterUnit.model');
  const { resolveProductForm } = require('../src/services/quote/quoteFormTemplates.service');

  const origCatFind = QuoteCategory.find;
  const origTplFind = QuoteFormTemplate.find;
  const origUnitFind = QuoteMasterUnit.find;
  const origAttrFind = QuoteMasterAttribute.find;

  const idRootLaptop = '507f1f77bcf86cd799439001';
  const idCompAcc = '507f1f77bcf86cd799439002';
  const idRootCctvAcc = '507f1f77bcf86cd799439003';
  const idSmps = '507f1f77bcf86cd799439004';
  const attrProc = '507f1f77bcf86cd799439011';
  const attrSubtype = '507f1f77bcf86cd799439012';
  const attrAccType = '507f1f77bcf86cd799439013';

  const makeChain = (rows) => ({ select: () => ({ lean: async () => rows }), lean: async () => rows });
  QuoteCategory.find = () => makeChain([
    { _id: idRootLaptop, parentId: null, inheritParentAttributes: true, attributes: [] },
    { _id: idCompAcc, parentId: idRootLaptop, inheritParentAttributes: false, attributes: [{ attributeId: attrSubtype, isRequired: false, section: 'essential', sortOrder: 1 }] },
    { _id: idRootCctvAcc, parentId: null, inheritParentAttributes: true, attributes: [] },
    { _id: idSmps, parentId: idRootCctvAcc, inheritParentAttributes: true, specDefaults: { 'cctv-accessory-type': 'smps' }, attributes: [] },
  ]);
  QuoteFormTemplate.find = () => makeChain([
    {
      _id: '507f1f77bcf86cd799439021', name: 'Laptops', slug: 'laptops-desktops', isActive: true,
      assignedCategoryIds: [idRootLaptop],
      fields: [{ _id: '507f1f77bcf86cd799439031', attributeId: attrProc, section: 'essential', isRequired: true, sortOrder: 1 }],
    },
    {
      _id: '507f1f77bcf86cd799439022', name: 'CCTV Accessories', slug: 'cctv-accessories', isActive: true,
      assignedCategoryIds: [idRootCctvAcc],
      fields: [{ _id: '507f1f77bcf86cd799439032', attributeId: attrAccType, section: 'essential', isRequired: false, sortOrder: 1 }],
    },
  ]);
  QuoteMasterUnit.find = () => makeChain([]);
  QuoteMasterAttribute.find = () => makeChain([
    { _id: attrProc, name: 'Processor', slug: 'processor', valueType: 'text', options: [] },
    { _id: attrSubtype, name: 'Product Type', slug: 'product-subtype', valueType: 'text', options: [] },
    { _id: attrAccType, name: 'Accessory Type', slug: 'cctv-accessory-type', valueType: 'select', options: [{ value: 'smps', label: 'SMPS Power Supply' }] },
  ]);

  try {
    const compForm = await resolveProductForm({ categoryIds: [idCompAcc] });
    assert.deepEqual(compForm.fields.map((f) => f.slug), ['product-subtype']);

    const smpsForm = await resolveProductForm({ categoryIds: [idSmps] });
    assert.deepEqual(smpsForm.resolvedSpecDefaults, { 'cctv-accessory-type': 'smps' });
    assert.deepEqual(smpsForm.autoDeterminedSlugs, ['cctv-accessory-type']);
  } finally {
    QuoteCategory.find = origCatFind;
    QuoteFormTemplate.find = origTplFind;
    QuoteMasterUnit.find = origUnitFind;
    QuoteMasterAttribute.find = origAttrFind;
  }
});
