const {
  quoteCompatibilityRuleDtoSchema,
  quoteCompatibilityRuleListResponseSchema,
  quoteDeleteResponseSchema,
} = require('@servicedunia/contracts');
const { CONTENT_STATUS, PUBLICATION_ENTITY_TYPES } = require('../../constants');
const QuoteCompatibilityRule = require('../../models/quoteCompatibilityRule.model');
const Setting = require('../../models/setting.model');
const { assertCanTransitionStatus, assertCanUpdateContent, resolveCreateStatus } = require('../publication.guard');
const { recordPublicationAudit } = require('../publication.service');
const { triggerFrontendRevalidation } = require('../revalidation.service');
const { applySlugUpdateToPayload, resolveSlugForCreate, syncSlugLockOnStatus } = require('../slug.service');
const { isQueryable } = require('./quoteCategoryGuards.service');
const { listPagedNamedQuoteDocs, pickDefinedOptional, toIso, unsetNullishFields } = require('./quoteDtoHelpers');

const OPTIONAL_RULE_FIELDS = [
  'description',
  'capacityAttributeSlug',
  'compareAttributeSlug',
  'compareTargetAttributeSlug',
  'compareOperator',
];

function mapConditions(list) {
  return (list || []).map((c) => ({
    attributeSlug: c.attributeSlug,
    operator: c.operator,
    ...(c.value !== undefined && c.value !== null ? { value: c.value } : {}),
  }));
}

function toRuleDto(doc) {
  return quoteCompatibilityRuleDtoSchema.parse({
    id: String(doc._id),
    name: doc.name,
    slug: doc.slug,
    ...pickDefinedOptional(doc, OPTIONAL_RULE_FIELDS),
    ruleType: doc.ruleType,
    sourceCategorySlugs: (doc.sourceCategorySlugs || []).filter(Boolean),
    targetCategorySlug: doc.targetCategorySlug,
    sourceConditions: mapConditions(doc.sourceConditions),
    exclusionConditions: mapConditions(doc.exclusionConditions),
    targetConditions: mapConditions(doc.targetConditions),
    quantityMode: doc.quantityMode || 'per_source_unit',
    quantityRatio: doc.quantityRatio ?? 1,
    quantityMin: doc.quantityMin ?? 1,
    requirement: doc.requirement || 'optional',
    priority: doc.priority ?? 100,
    customerTitle: doc.customerTitle,
    customerMessage: doc.customerMessage,
    status: doc.status || CONTENT_STATUS.DRAFT,
    createdAt: toIso(doc.createdAt),
    updatedAt: toIso(doc.updatedAt),
  });
}

async function listAdminRules(query = {}) {
  const { rows, total } = await listPagedNamedQuoteDocs({
    Model: QuoteCompatibilityRule,
    sort: { priority: -1, name: 1 },
    query,
  });
  return quoteCompatibilityRuleListResponseSchema.parse({ items: rows.map(toRuleDto), total });
}

async function markRulesInitialized() {
  if (!isQueryable(Setting, 'updateOne')) return;
  await Setting.updateOne({}, { $set: { quoteRulesInitialized: true } }, { upsert: false });
}

async function listPublicRules() {
  const [rows, totalRules, settingDoc] = await Promise.all([
    QuoteCompatibilityRule.find({ status: CONTENT_STATUS.PUBLISHED }).sort({ priority: -1, name: 1 }).lean(),
    isQueryable(QuoteCompatibilityRule, 'countDocuments') ? QuoteCompatibilityRule.countDocuments({}) : Promise.resolve(0),
    isQueryable(Setting, 'findOne') ? Setting.findOne({}).select('quoteRulesInitialized').lean() : Promise.resolve(null),
  ]);
  const rulesConfigured = Boolean(totalRules > 0 || settingDoc?.quoteRulesInitialized);
  return quoteCompatibilityRuleListResponseSchema.parse({
    items: rows.map(toRuleDto),
    total: rows.length,
    rulesConfigured,
  });
}

async function createRule(body, actor) {
  const status = resolveCreateStatus(body, actor);
  const slug = await resolveSlugForCreate({
    Model: QuoteCompatibilityRule,
    sourceText: body.name,
    requestedSlug: body.slug,
    fieldName: 'name',
  });
  const created = await QuoteCompatibilityRule.create({
    ...body,
    ...pickDefinedOptional(body, OPTIONAL_RULE_FIELDS),
    slug,
    status,
    slugLocked: status !== CONTENT_STATUS.DRAFT,
  });
  await markRulesInitialized();
  await recordPublicationAudit({
    entityType: PUBLICATION_ENTITY_TYPES.QUOTE_COMPATIBILITY_RULE || 'QUOTE_COMPATIBILITY_RULE',
    entityId: created._id,
    entitySlug: created.slug,
    entityTitle: created.name,
    previousStatus: CONTENT_STATUS.DRAFT,
    nextStatus: status,
    actor,
  });
  if (status === CONTENT_STATUS.PUBLISHED) triggerFrontendRevalidation(['/quote', '/quote/basket']);
  return toRuleDto(created.toObject());
}

async function updateRule(id, body, actor) {
  const existing = await QuoteCompatibilityRule.findById(id);
  if (!existing) return null;
  assertCanUpdateContent(existing, body, actor);
  const prevStatus = existing.status;
  const patch = { ...body };
  unsetNullishFields(existing, patch, OPTIONAL_RULE_FIELDS);
  await applySlugUpdateToPayload({ Model: QuoteCompatibilityRule, doc: existing, payload: patch, sourceField: 'name' });
  Object.assign(existing, patch);
  syncSlugLockOnStatus(existing, prevStatus, existing.status);
  await existing.save();
  if (existing.status === CONTENT_STATUS.PUBLISHED || prevStatus === CONTENT_STATUS.PUBLISHED) {
    triggerFrontendRevalidation(['/quote', '/quote/basket']);
  }
  return toRuleDto(existing.toObject());
}

async function updateRuleStatus(id, status, actor) {
  const nextStatus = assertCanTransitionStatus(status, actor);
  const existing = await QuoteCompatibilityRule.findById(id);
  if (!existing) return null;
  const prevStatus = existing.status;
  if (prevStatus !== nextStatus) {
    existing.status = nextStatus;
    syncSlugLockOnStatus(existing, prevStatus, nextStatus);
    await existing.save();
    await recordPublicationAudit({
      entityType: PUBLICATION_ENTITY_TYPES.QUOTE_COMPATIBILITY_RULE || 'QUOTE_COMPATIBILITY_RULE',
      entityId: existing._id,
      entitySlug: existing.slug,
      entityTitle: existing.name,
      previousStatus: prevStatus,
      nextStatus,
      actor,
    });
    triggerFrontendRevalidation(['/quote', '/quote/basket']);
  }
  return toRuleDto(existing.toObject());
}

async function deleteRule(id) {
  const deleted = await QuoteCompatibilityRule.findByIdAndDelete(id).lean();
  if (!deleted) return null;
  await markRulesInitialized();
  if (deleted.status === CONTENT_STATUS.PUBLISHED) triggerFrontendRevalidation(['/quote', '/quote/basket']);
  return quoteDeleteResponseSchema.parse({ id: String(deleted._id) });
}

module.exports = {
  createRule,
  deleteRule,
  listAdminRules,
  listPublicRules,
  markRulesInitialized,
  toRuleDto,
  updateRule,
  updateRuleStatus,
};
