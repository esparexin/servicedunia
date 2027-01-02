import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { CONTENT_STATUS, ROLES } = require('../src/constants');
const QuoteCompatibilityRule = require('../src/models/quoteCompatibilityRule.model');
const Setting = require('../src/models/setting.model');
const { listPublicRules, toRuleDto, updateRuleStatus } = require('../src/services/quote/quoteCompatibilityRules.service');
const { seedQuoteCompatibilityRules } = require('../src/scripts/seedQuoteCompatibilityRules');

test('seedQuoteCompatibilityRules requires --confirm-apply and provides dry-run plan', async () => {
  const dry = await seedQuoteCompatibilityRules({ apply: false });
  assert.equal(dry.mode, 'dry-run');
  assert.ok(dry.preparedCount >= 5);

  await assert.rejects(
    () => seedQuoteCompatibilityRules({ apply: true, confirmApply: false }),
    /--confirm-apply/,
  );
});

test('quoteCompatibilityRules DTO and status guard enforce SUPER_ADMIN gate and omit undefined optional keys', async () => {
  const dto = toRuleDto({
    _id: '507f1f77bcf86cd799439301',
    name: 'Test BNC Rule',
    slug: 'test-bnc-rule',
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
    customerTitle: 'BNC Pins',
    customerMessage: 'Need {qty}',
    status: CONTENT_STATUS.DRAFT,
    description: null,
    capacityAttributeSlug: '',
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  assert.equal('description' in dto, false);
  assert.equal('capacityAttributeSlug' in dto, false);

  await assert.rejects(
    () => updateRuleStatus('507f1f77bcf86cd799439301', CONTENT_STATUS.PUBLISHED, { _id: 'a1', role: ROLES.ADMIN }),
    /SUPER_ADMIN|Super Admin|Only/,
  );

  const origFindById = QuoteCompatibilityRule.findById;
  QuoteCompatibilityRule.findById = async () => null;
  try {
    const missing = await updateRuleStatus('507f1f77bcf86cd799439301', CONTENT_STATUS.PUBLISHED, {
      _id: 'sa1',
      role: ROLES.SUPER_ADMIN,
    });
    assert.equal(missing, null);
  } finally {
    QuoteCompatibilityRule.findById = origFindById;
  }
});

test('listPublicRules distinguishes uninitialized DB from draft-only or intentionally deleted rules', async () => {
  const origFind = QuoteCompatibilityRule.find;
  const origCount = QuoteCompatibilityRule.countDocuments;
  const origSettingFindOne = Setting.findOne;

  const emptyCursor = () => ({ sort: () => ({ lean: async () => [] }) });
  try {
    QuoteCompatibilityRule.find = emptyCursor;
    QuoteCompatibilityRule.countDocuments = async () => 0;
    Setting.findOne = () => ({ select: () => ({ lean: async () => ({ quoteRulesInitialized: false }) }) });
    const uninitialized = await listPublicRules();
    assert.equal(uninitialized.rulesConfigured, false);
    assert.equal(uninitialized.items.length, 0);

    // Draft-only rules exist -> rulesConfigured = true
    QuoteCompatibilityRule.countDocuments = async () => 3;
    const draftOnly = await listPublicRules();
    assert.equal(draftOnly.rulesConfigured, true);
    assert.equal(draftOnly.items.length, 0);

    // All rules deleted intentionally after initialization -> quoteRulesInitialized keeps rulesConfigured = true
    QuoteCompatibilityRule.countDocuments = async () => 0;
    Setting.findOne = () => ({ select: () => ({ lean: async () => ({ quoteRulesInitialized: true }) }) });
    const deletedAll = await listPublicRules();
    assert.equal(deletedAll.rulesConfigured, true);
    assert.equal(deletedAll.items.length, 0);
  } finally {
    QuoteCompatibilityRule.find = origFind;
    QuoteCompatibilityRule.countDocuments = origCount;
    Setting.findOne = origSettingFindOne;
  }
});
