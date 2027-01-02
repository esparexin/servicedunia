import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import * as esmContracts from '../dist/esm/index.js';

const require = createRequire(import.meta.url);
const cjsContracts = require('../dist/cjs/index.js');

test('evaluateQuoteCctvCompatibility validates channel headroom, tech/res match, power, and accessories', () => {
  assert.equal(typeof cjsContracts.evaluateQuoteCctvCompatibility, 'function');

  const bncSystem = esmContracts.evaluateQuoteCctvCompatibility([
    {
      name: '8Ch DVR',
      quantity: 1,
      categorySlugs: ['dvr-recorders'],
      specifications: { 'recorder-type': 'dvr', channels: '8-ch', 'max-resolution-supported': '5mp', 'sata-hdd-bays': 1 },
    },
    {
      name: '2MP Bullet Camera',
      quantity: 5,
      categorySlugs: ['bullet-cameras'],
      specifications: { 'camera-shape': 'bullet', 'camera-connectivity': ['bnc'], 'recorder-compatibility': 'dvr-xvr', resolution: '2mp' },
    },
  ]);
  assert.equal(bncSystem.hasCctvItems, true);
  assert.equal(bncSystem.metrics.remainingChannels, 3);
  assert.ok(bncSystem.checks.some((c) => c.id === 'channel-capacity' && c.level === 'ok'));
  assert.ok(bncSystem.checks.some((c) => c.id === 'smps-required'));
  assert.ok(bncSystem.checks.some((c) => c.id === 'bnc-cabling' && c.detail.includes('10 BNC connectors')));
  assert.ok(bncSystem.checks.some((c) => c.id === 'surveillance-hdd'));

  const mismatch = esmContracts.evaluateQuoteCctvCompatibility([
    {
      name: '4Ch NVR',
      quantity: 1,
      categorySlugs: ['nvr-recorders'],
      specifications: { 'recorder-type': 'nvr', channels: '4-ch', 'max-resolution-supported': '4mp', 'poe-ports': 4 },
    },
    {
      name: '5MP IP Camera',
      quantity: 6,
      categorySlugs: ['dome-cameras'],
      specifications: { 'camera-shape': 'dome', 'camera-connectivity': ['ethernet-ip'], 'recorder-compatibility': 'nvr-ip', resolution: '5mp' },
    },
  ]);
  assert.equal(mismatch.metrics.remainingChannels, -2);
  assert.ok(mismatch.checks.some((c) => c.id === 'channel-capacity' && c.level === 'warning'));
  assert.ok(mismatch.checks.some((c) => c.id === 'resolution-limit' && c.level === 'warning'));
  assert.ok(mismatch.checks.some((c) => c.id === 'poe-capacity' && c.level === 'warning'));

  const techMismatch = cjsContracts.evaluateQuoteCctvCompatibility([
    {
      name: '4Ch NVR',
      quantity: 1,
      categorySlugs: ['nvr-recorders'],
      specifications: { 'recorder-type': 'nvr', channels: '4-ch' },
    },
    {
      name: '2MP Analog Camera',
      quantity: 2,
      categorySlugs: ['dome-cameras'],
      specifications: { 'camera-shape': 'dome', 'camera-connectivity': ['bnc'] },
    },
  ]);
  assert.ok(techMismatch.checks.some((c) => c.id === 'tech-bnc-nvr' && c.level === 'warning'));

  // Restored power-supply specs: solar/battery standalone cameras don't trigger SMPS/PoE warnings
  const solarOnly = esmContracts.evaluateQuoteCctvCompatibility([
    {
      name: '4G Solar Camera',
      quantity: 2,
      categorySlugs: ['solar-cameras'],
      specifications: {
        'camera-shape': 'bullet',
        'camera-connectivity': ['4g-sim'],
        'power-supply': 'solar-battery',
      },
    },
  ]);
  assert.ok(!solarOnly.checks.some((c) => c.id === 'smps-required'));
  assert.ok(!solarOnly.checks.some((c) => c.id === 'poe-capacity'));

  // Restored power-supply & spec labels for power-supply, lens-size, camera-movement, bnc-signal-format
  assert.equal(esmContracts.DEPRECATED_CAMERA_SPEC_KEYS.size, 0);
  assert.equal(esmContracts.formatSpecificationLabel('power-supply'), 'Power Source');
  assert.equal(esmContracts.formatSpecificationLabel('lens-size'), 'Lens Size');
  assert.equal(esmContracts.formatSpecificationLabel('camera-movement'), 'Camera Movement');
  assert.equal(esmContracts.formatSpecificationLabel('bnc-signal-format'), 'BNC Signal Format');
  assert.equal(esmContracts.formatSpecificationValue('lens-size', '3-6mm'), '3.6mm');
  assert.equal(esmContracts.formatSpecificationValue('power-supply', 'poe'), 'PoE (802.3af/at)');
});

test('evaluateSmartQuoteRules executes declarative Admin-configured rules, ratios, exclusions, and capacities without eval', () => {
  const mkRule = (override) => ({
    id: '507f1f77bcf86cd799439011',
    name: 'Rule',
    slug: 'rule-slug',
    ruleType: 'recommend_accessory',
    sourceCategorySlugs: ['cctv-cameras'],
    targetCategorySlug: 'bnc-dc-connectors',
    sourceConditions: [],
    exclusionConditions: [],
    targetConditions: [],
    quantityMode: 'per_source_unit',
    quantityRatio: 2,
    quantityMin: 2,
    requirement: 'essential',
    priority: 100,
    customerTitle: 'BNC Connectors',
    customerMessage: 'Add {qty} connectors for {sourceQty} cameras.',
    status: 'PUBLISHED',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...override,
  });

  const rules = [
    mkRule({
      slug: 'bnc-connectors',
      sourceConditions: [{ attributeSlug: 'camera-connectivity', operator: 'in', value: ['bnc'] }],
      exclusionConditions: [{ attributeSlug: 'power-supply', operator: 'in', value: ['solar-battery'] }],
    }),
    mkRule({
      id: '507f1f77bcf86cd799439012',
      name: 'DVR Channels',
      slug: 'dvr-channels',
      ruleType: 'capacity_check',
      sourceCategorySlugs: ['dvr-recorders'],
      targetCategorySlug: 'cctv-cameras',
      capacityAttributeSlug: 'channels',
      quantityMode: 'fixed',
      quantityRatio: 1,
      customerTitle: 'DVR Channel Check',
      customerMessage: 'Exceeds {capacity} channels by {qty}.',
    }),
    mkRule({
      id: '507f1f77bcf86cd799439013',
      name: 'Resolution Check',
      slug: 'res-check',
      ruleType: 'compatibility_check',
      sourceCategorySlugs: ['cctv-cameras'],
      targetCategorySlug: 'dvr-recorders',
      compareAttributeSlug: 'resolution',
      compareTargetAttributeSlug: 'max-resolution-supported',
      compareOperator: 'lte',
      requirement: 'warning',
      customerTitle: 'Resolution mismatch',
      customerMessage: 'Camera resolution exceeds DVR limit.',
    }),
    mkRule({
      id: '507f1f77bcf86cd799439014',
      name: 'Draft Disabled Rule',
      slug: 'draft-rule',
      status: 'DRAFT',
      customerTitle: 'Should not appear',
    }),
  ];

  // 3x 5MP Analog BNC cameras + 4Ch 4MP DVR -> capacity ok (1 left), res warning, 6 BNC recommended
  const analogOut = esmContracts.evaluateSmartQuoteRules(
    [
      { name: '4Ch 4MP DVR', quantity: 1, categorySlugs: ['dvr-recorders'], specifications: { channels: '4-ch', 'max-resolution-supported': '4mp' } },
      { name: '5MP Bullet', quantity: 3, categorySlugs: ['cctv-cameras'], specifications: { 'camera-connectivity': ['bnc'], resolution: '5mp' } },
    ],
    rules,
  );
  assert.ok(analogOut.some((f) => f.id === 'rule-dvr-channels' && f.level === 'ok' && f.remainingCapacity === 1));
  assert.ok(analogOut.some((f) => f.id === 'rule-res-check' && f.level === 'warning'));
  assert.ok(analogOut.some((f) => f.id === 'rule-bnc-connectors' && f.recommendedQuantity === 6 && f.detail.includes('6 connectors for 3 cameras')));
  assert.ok(!analogOut.some((f) => f.id === 'rule-draft-rule'));

  // Standalone solar camera is excluded from BNC connectors
  const solarOut = esmContracts.evaluateSmartQuoteRules(
    [{ name: 'Solar 4G Cam', quantity: 2, categorySlugs: ['cctv-cameras'], specifications: { 'camera-connectivity': ['bnc'], 'power-supply': 'solar-battery' } }],
    rules,
  );
  assert.equal(solarOut.some((f) => f.id === 'rule-bnc-connectors'), false);
});

test('resolveSmartQuoteFindings never silently falls back to legacy rules when configured, empty/disabled, loading, or errored', () => {
  const sampleItems = [
    {
      name: '2MP Bullet Camera',
      quantity: 2,
      categorySlugs: ['bullet-cameras'],
      specifications: { 'camera-shape': 'bullet', 'camera-connectivity': ['bnc'], resolution: '2mp' },
    },
  ];

  // 1. Loading & Error: never run legacy fallback
  const loadingOut = esmContracts.resolveSmartQuoteFindings({
    items: sampleItems,
    rulesStatus: 'loading',
    rules: [],
    rulesConfigured: false,
  });
  assert.equal(loadingOut.mode, 'loading');
  assert.equal(loadingOut.findings.length, 0);

  const errorOut = esmContracts.resolveSmartQuoteFindings({
    items: sampleItems,
    rulesStatus: 'error',
    rules: [],
    rulesConfigured: false,
  });
  assert.equal(errorOut.mode, 'error');
  assert.equal(errorOut.findings.length, 0);

  // 2. Uninitialized DB (rulesConfigured: false): transitional legacy fallback runs
  const uninitOut = esmContracts.resolveSmartQuoteFindings({
    items: sampleItems,
    rulesStatus: 'ready',
    rules: [],
    rulesConfigured: false,
  });
  assert.equal(uninitOut.mode, 'legacy_fallback');
  assert.ok(uninitOut.findings.some((f) => f.id === 'smps-required'));

  // 3. Configured DB with all rules disabled / draft-only / deleted (rulesConfigured: true, rules: []): legacy NEVER reactivates
  const disabledOut = esmContracts.resolveSmartQuoteFindings({
    items: sampleItems,
    rulesStatus: 'ready',
    rules: [],
    rulesConfigured: true,
  });
  assert.equal(disabledOut.mode, 'configured');
  assert.equal(disabledOut.findings.length, 0);
});
