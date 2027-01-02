import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractProductAutofillSuggestions,
  formatProductSpecifications,
  inspectSpecificationCompatibility,
  resolveCategorySpecDefaults,
  sliceEffectiveCategoryChain,
} from '../dist/esm/index.js';

const baseMeta = {
  isRequired: false,
  section: 'essential',
  sortOrder: 0,
  defaultValue: null,
  isVariantOption: false,
  source: 'template',
  sourceTemplateId: '507f1f77bcf86cd799439001',
  sourceCategoryId: null,
  minValue: null,
  maxValue: null,
  stepValue: null,
  validationRegex: null,
  displayGroup: null,
  isSearchable: true,
  isFilterable: true,
  isDisplayable: true,
  schemaVersion: 1,
};

function makeField(partial) {
  return {
    ...baseMeta,
    attributeId: `507f1f77bcf86cd7994390${String(partial.slug.length).padStart(2, '0')}`,
    unitId: null,
    unitSymbol: null,
    options: [],
    conditionalRule: null,
    ...partial,
  };
}

const CAMERA_FIELDS = [
  makeField({ slug: 'camera-shape', name: 'Camera Type', valueType: 'select', options: [{ value: 'dome', label: 'Dome' }, { value: 'bullet', label: 'Bullet' }] }),
  makeField({ slug: 'resolution', name: 'Resolution', valueType: 'text', options: [{ value: '2-4mp', label: '2.4MP' }, { value: '4mp', label: '4MP' }, { value: '5mp', label: '5MP' }, { value: '8mp-4k', label: '8MP (4K)' }] }),
  makeField({ slug: 'lens-size', name: 'Lens Size', valueType: 'select', options: [{ value: '2-8mm', label: '2.8mm' }, { value: '3-6mm', label: '3.6mm' }, { value: '4mm', label: '4mm' }] }),
  makeField({ slug: 'ir-night-vision-range', name: 'Night Vision Range', valueType: 'number', unitSymbol: 'm' }),
  makeField({ slug: 'audio-support', name: 'Audio Support', valueType: 'select', options: [{ value: 'none', label: 'None' }, { value: 'built-in-mic', label: 'Built-in Mic' }, { value: 'two-way-audio', label: 'Two-Way Audio' }] }),
  makeField({ slug: 'weatherproof-rating', name: 'Indoor / Outdoor', valueType: 'select', options: [{ value: 'indoor', label: 'Indoor' }, { value: 'outdoor', label: 'Outdoor' }] }),
  makeField({ slug: 'warranty', name: 'Warranty', valueType: 'text' }),
];

const SWITCH_FIELDS = [
  makeField({ slug: 'network-device-type', name: 'Device Type', valueType: 'select', options: [{ value: 'switch', label: 'Network Switch' }, { value: 'poe-switch', label: 'PoE Switch' }] }),
  makeField({ slug: 'port-speed', name: 'Port Speed', valueType: 'select', options: [{ value: '100m', label: '10/100M' }, { value: '1g', label: '1G Gigabit' }] }),
  makeField({ slug: 'port-count', name: 'Port Count', valueType: 'number' }),
  makeField({ slug: 'poe-ports', name: 'PoE Ports', valueType: 'number', conditionalRule: { dependsOnAttributeSlug: 'network-device-type', operator: 'in', value: ['poe-switch', 'poe-injector'] } }),
  makeField({ slug: 'uplink-ports', name: 'Uplink Ports', valueType: 'number' }),
  makeField({ slug: 'poe-budget-watts', name: 'PoE Budget', valueType: 'number', unitSymbol: 'W', conditionalRule: { dependsOnAttributeSlug: 'network-device-type', operator: 'in', value: ['poe-switch', 'poe-injector'] } }),
];

test('distinguishes megapixels, lens size, IR range, brand, model, and manual conflicts cleanly', () => {
  const brands = [{ _id: 'b1', name: 'CP PLUS', slug: 'cp-plus', aliases: ['cp plus'] }];
  const suggestions = extractProductAutofillSuggestions({
    name: 'CP PLUS 4MP IP Bullet Camera CP-UNC-BE41L3-V2',
    description: '4MP Resolution, 3.6mm Fixed Lens, 30m IR Night Vision, Built-in Mic, IP67 Outdoor Weatherproof, 2 Years Warranty',
    brands,
    fields: CAMERA_FIELDS,
    currentValues: { specifications: { 'lens-size': '2-8mm' } },
  });
  const byKey = new Map(suggestions.map((s) => [s.key, s]));
  assert.equal(byKey.get('brandId')?.value, 'b1');
  assert.equal(byKey.get('model')?.value, 'CP-UNC-BE41L3-V2');
  assert.equal(byKey.get('spec:resolution')?.value, '4mp');
  assert.equal(byKey.get('spec:lens-size')?.status, 'conflict');
  assert.equal(byKey.get('spec:lens-size')?.value, '3-6mm');
  assert.equal(byKey.get('spec:ir-night-vision-range')?.value, 30);
  assert.equal(byKey.get('spec:audio-support')?.value, 'built-in-mic');
  assert.equal(byKey.get('spec:warranty')?.value, '2 years');
});

test('separates total network ports, PoE ports, uplink ports, and PoE budget on PoE switches', () => {
  const suggestions = extractProductAutofillSuggestions({
    name: 'Hikvision DS-3E0106P-E/M 6-Port 100Mbps Unmanaged PoE Switch',
    description: 'Includes 4 PoE+ Ports + 2 Uplink Ports, 60W PoE Budget',
    brands: [{ _id: 'b2', name: 'Hikvision', slug: 'hikvision', aliases: [] }],
    fields: SWITCH_FIELDS,
  });
  const byKey = new Map(suggestions.map((s) => [s.key, s]));
  assert.equal(byKey.get('spec:network-device-type')?.value, 'poe-switch');
  assert.equal(byKey.get('spec:port-count')?.value, 6);
  assert.equal(byKey.get('spec:poe-ports')?.value, 4);
  assert.equal(byKey.get('spec:uplink-ports')?.value, 2);
  assert.equal(byKey.get('spec:poe-budget-watts')?.value, 60);
});

test('never guesses missing fields solely from a model number and avoids cable length vs IR confusion', () => {
  const cableField = [makeField({ slug: 'cable-length', name: 'Cable Length', valueType: 'number', unitSymbol: 'm' })];
  const irCableRes = extractProductAutofillSuggestions({
    name: 'Dome Cam X200',
    description: '30m IR Night Vision',
    fields: cableField,
  });
  assert.equal(irCableRes.some((s) => s.key === 'spec:cable-length'), false);

  const modelOnlyRes = extractProductAutofillSuggestions({
    name: 'CP-UNC-BE41L3-V2',
    fields: CAMERA_FIELDS,
  });
  assert.equal(modelOnlyRes.some((s) => s.target === 'spec'), false);
});

test('category resolution, defaults, compatibility warnings, and metadata spec formatting work cleanly', () => {
  const sliced = sliceEffectiveCategoryChain([
    { id: 'root', parentId: null, inheritParentAttributes: true },
    { id: 'child', parentId: 'root', inheritParentAttributes: false },
    { id: 'leaf', parentId: 'child', inheritParentAttributes: true },
  ]);
  assert.deepEqual(sliced.map((c) => c.id), ['child', 'leaf']);

  const unanimous = resolveCategorySpecDefaults([
    [{ id: 'root', parentId: null }, { id: 'smps', parentId: 'root', specDefaults: { 'cctv-accessory-type': 'smps' } }],
  ]);
  assert.deepEqual(unanimous, { resolvedSpecDefaults: { 'cctv-accessory-type': 'smps' }, autoDeterminedSlugs: ['cctv-accessory-type'] });

  const ambiguous = resolveCategorySpecDefaults([
    [{ id: 'smps', parentId: null, specDefaults: { 'cctv-accessory-type': 'smps' } }],
    [{ id: 'rack', parentId: null, specDefaults: { 'cctv-accessory-type': 'rack' } }],
  ]);
  assert.deepEqual(ambiguous, { resolvedSpecDefaults: {}, autoDeterminedSlugs: [] });

  const autoSwitch = extractProductAutofillSuggestions({
    name: '6-Port Gigabit Switch 60W PoE Budget 4 PoE Ports',
    fields: SWITCH_FIELDS,
    resolvedSpecDefaults: { 'network-device-type': 'poe-switch' },
    autoDeterminedSlugs: ['network-device-type'],
  });
  assert.equal(autoSwitch.some((s) => s.key === 'spec:network-device-type'), false);
  assert.equal(autoSwitch.find((s) => s.key === 'spec:poe-budget-watts')?.value, 60);

  const compat = inspectSpecificationCompatibility(
    { 'camera-shape': 'dome', 'poe-ports': 8, 'network-device-type': 'switch' },
    SWITCH_FIELDS,
  );
  assert.deepEqual(compat.unmappedKeys, ['camera-shape']);
  assert.deepEqual(compat.hiddenKeys, ['poe-ports']);

  const scopedRows = formatProductSpecifications(
    { 'cctv-accessory-type': 'smps', 'output-channels': 16, 'connector-type': 'bnc', 'camera-shape': 'dome' },
    [
      {
        slug: 'cctv-accessory-type', name: 'Accessory Type', valueType: 'select', unitSymbol: null,
        options: [{ value: 'smps', label: 'SMPS Power Supply' }], conditionalRule: null,
        section: 'essential', sortOrder: 1, autoDetermined: true, isDisplayable: true,
      },
      {
        slug: 'output-channels', name: 'Output Channels', valueType: 'number', unitSymbol: 'Ch',
        options: [], conditionalRule: null, section: 'essential', sortOrder: 2,
        displayGroup: 'Power & Electrical', isDisplayable: true,
      },
      {
        slug: 'connector-type', name: 'Connector Type', valueType: 'select', unitSymbol: null,
        options: [{ value: 'bnc', label: 'BNC' }],
        conditionalRule: { dependsOnAttributeSlug: 'cctv-accessory-type', operator: 'eq', value: 'bnc-connector' },
        section: 'additional', sortOrder: 3, isDisplayable: true,
      },
    ],
  );
  assert.deepEqual(scopedRows.map((r) => ({ key: r.key, value: r.value, tier: r.tier })), [
    { key: 'output-channels', value: '16 Ch', tier: 'basic' },
  ]);
});
