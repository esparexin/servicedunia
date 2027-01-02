const {
  formTemplateListResponseSchema,
  getCategoryAncestorChain,
  mergeResolvedFieldLists,
  quoteDeleteResponseSchema,
  resolveCategorySpecDefaults,
  resolvedProductFormSchema,
  sliceEffectiveCategoryChain,
  toResolvedFieldFromCategoryAttribute,
  toResolvedFieldFromTemplate,
} = require('@servicedunia/contracts');
const { runInTransaction } = require('../../config/db');
const QuoteCategory = require('../../models/quoteCategory.model');
const QuoteFormTemplate = require('../../models/quoteFormTemplate.model');
const QuoteMasterAttribute = require('../../models/quoteMasterAttribute.model');
const QuoteMasterUnit = require('../../models/quoteMasterUnit.model');
const QuoteProduct = require('../../models/quoteProduct.model');
const { triggerFrontendRevalidation } = require('../revalidation.service');
const { toFormTemplateDto, toMasterAttributeDto } = require('./quoteMasterDto');
const { flagProductsRequiringSpecReview } = require('./quoteSpecReview.service');

async function loadAttributeMap() {
  const rows = await QuoteMasterAttribute.find().lean();
  return new Map(rows.map((a) => [String(a._id), a]));
}

async function listTemplates() {
  const [rows, attrMap] = await Promise.all([
    QuoteFormTemplate.find().sort({ name: 1 }).lean(),
    loadAttributeMap(),
  ]);
  const items = rows.map((row) => toFormTemplateDto(row, attrMap));
  return formTemplateListResponseSchema.parse({ items, total: items.length });
}

async function getTemplateById(id) {
  const [doc, attrMap] = await Promise.all([QuoteFormTemplate.findById(id).lean(), loadAttributeMap()]);
  return doc ? toFormTemplateDto(doc, attrMap) : null;
}

async function clearDuplicateCategoryOwnership(excludeTemplateId, categoryIds, session = null) {
  if (!categoryIds || categoryIds.length === 0) return;
  await QuoteFormTemplate.updateMany(
    { _id: { $ne: excludeTemplateId } },
    { $pull: { assignedCategoryIds: { $in: categoryIds } } },
    session ? { session } : undefined,
  );
}

async function createTemplate(body) {
  const { categoryIds, ...rest } = body;
  const created = await runInTransaction(async (session) => {
    const payload = { ...rest, assignedCategoryIds: categoryIds || [] };
    const doc = session
      ? (await QuoteFormTemplate.create([payload], { session }))[0]
      : await QuoteFormTemplate.create(payload);
    await clearDuplicateCategoryOwnership(doc._id, doc.assignedCategoryIds, session);
    return doc;
  });
  const attrMap = await loadAttributeMap();
  return toFormTemplateDto(created.toObject(), attrMap);
}

async function updateTemplate(id, body) {
  const { categoryIds, ...rest } = body;
  const updated = await runInTransaction(async (session) => {
    const updateFields = { ...rest };
    if (categoryIds !== undefined) {
      await clearDuplicateCategoryOwnership(id, categoryIds, session);
      updateFields.assignedCategoryIds = categoryIds;
    }
    return await QuoteFormTemplate.findByIdAndUpdate(
      id,
      { $set: updateFields },
      { new: true, runValidators: true, ...(session ? { session } : {}) },
    ).lean();
  });
  if (!updated) return null;
  await flagProductsRequiringSpecReview({
    categoryIds: updated.assignedCategoryIds || [],
    templateId: updated._id,
    resolveFormFn: resolveProductForm,
  });
  triggerFrontendRevalidation(['/quote']);
  const attrMap = await loadAttributeMap();
  return toFormTemplateDto(updated, attrMap);
}

async function duplicateTemplate(id, body) {
  const source = await QuoteFormTemplate.findById(id).lean();
  if (!source) return null;
  const created = await QuoteFormTemplate.create({
    name: body.name,
    slug: body.slug,
    description: source.description ?? null,
    isActive: source.isActive !== false,
    schemaVersion: source.schemaVersion ?? 1,
    fields: source.fields || [],
    assignedCategoryIds: [],
  });
  const attrMap = await loadAttributeMap();
  return toFormTemplateDto(created.toObject(), attrMap);
}

async function assignTemplateCategories(id, categoryIds) {
  const template = await runInTransaction(async (session) => {
    const query = QuoteFormTemplate.findById(id);
    const found = await (session && typeof query?.session === 'function' ? query.session(session) : query);
    if (!found) return null;
    await clearDuplicateCategoryOwnership(found._id, categoryIds, session);
    found.assignedCategoryIds = categoryIds;
    await found.save(session ? { session } : undefined);
    return found;
  });
  if (!template) return null;
  await flagProductsRequiringSpecReview({
    categoryIds: template.assignedCategoryIds || [],
    templateId: template._id,
    resolveFormFn: resolveProductForm,
  });
  triggerFrontendRevalidation(['/quote']);
  const attrMap = await loadAttributeMap();
  return toFormTemplateDto(template.toObject(), attrMap);
}

async function deleteTemplate(id) {
  const inUse = await QuoteProduct.exists({ templateId: id, isDeleted: { $in: [false, true] } });
  if (inUse) {
    throw Object.assign(new Error('Form template is assigned to products and cannot be deleted'), { status: 409 });
  }
  const deleted = await QuoteFormTemplate.findByIdAndDelete(id).lean();
  return deleted ? quoteDeleteResponseSchema.parse({ id: String(deleted._id) }) : null;
}

function buildPublicSpecMetadata(resolvedForm) {
  if (!resolvedForm?.fields?.length) return [];
  const autoSet = new Set(resolvedForm.autoDeterminedSlugs || []);
  return resolvedForm.fields.map((f) => ({
    slug: f.slug,
    name: f.name,
    valueType: f.valueType,
    unitSymbol: f.unitSymbol,
    options: f.options,
    conditionalRule: f.conditionalRule ?? null,
    section: f.section,
    sortOrder: f.sortOrder,
    ...(f.displayGroup ? { displayGroup: f.displayGroup } : {}),
    isDisplayable: f.isDisplayable ?? true,
    ...(autoSet.has(f.slug) ? { autoDetermined: true } : {}),
  }));
}

function collectBranchFields(effectiveIds, tplByCategoryId, catById, attrMap, unitSymbols, appliedTemplates, seenApplied) {
  const branchMap = new Map();
  let closestTplIdx = -1;
  for (let i = effectiveIds.length - 1; i >= 0; i -= 1) {
    if (tplByCategoryId.has(effectiveIds[i])) { closestTplIdx = i; break; }
  }
  if (closestTplIdx >= 0) {
    const cid = effectiveIds[closestTplIdx];
    const tpl = tplByCategoryId.get(cid);
    if (!seenApplied.has(tpl.id)) {
      seenApplied.add(tpl.id);
      appliedTemplates.push({ id: tpl.id, name: tpl.name, slug: tpl.slug, categoryId: cid });
    }
    for (const f of tpl.fields) branchMap.set(f.attributeId, toResolvedFieldFromTemplate(f, unitSymbols, cid));
  }
  for (const cid of effectiveIds) {
    const catDoc = catById.get(cid);
    for (const entry of catDoc?.attributes || []) {
      const attr = attrMap.get(String(entry.attributeId));
      if (!attr) continue;
      const catAttr = {
        attributeId: String(entry.attributeId), isRequired: Boolean(entry.isRequired),
        section: entry.section || 'essential', sortOrder: entry.sortOrder ?? 0, attribute: toMasterAttributeDto(attr),
      };
      branchMap.set(catAttr.attributeId, toResolvedFieldFromCategoryAttribute(catAttr, unitSymbols, cid));
    }
  }
  return Array.from(branchMap.values());
}

async function loadFormContext() {
  const [categories, templates, units, attrMap] = await Promise.all([
    QuoteCategory.find().select('_id parentId attributes inheritParentAttributes specDefaults').lean(),
    QuoteFormTemplate.find({ isActive: true }).lean(),
    QuoteMasterUnit.find().select('_id symbol').lean(),
    loadAttributeMap(),
  ]);
  const unitSymbols = new Map(units.map((u) => [String(u._id), u.symbol]));
  const catNodes = categories.map((c) => ({
    id: String(c._id),
    parentId: c.parentId ? String(c.parentId) : null,
    inheritParentAttributes: c.inheritParentAttributes !== false,
    specDefaults: c.specDefaults && typeof c.specDefaults === 'object' ? c.specDefaults : null,
  }));
  const catById = new Map(categories.map((c) => [String(c._id), c]));
  const tplDtos = templates.map((t) => toFormTemplateDto(t, attrMap));
  const tplById = new Map(tplDtos.map((t) => [t.id, t]));
  const tplByCategoryId = new Map();
  for (const tpl of tplDtos) {
    for (const cid of tpl.assignedCategoryIds) tplByCategoryId.set(cid, tpl);
  }
  return { unitSymbols, catNodes, catById, tplById, tplByCategoryId, attrMap };
}

async function resolveProductForm({ categoryIds = [], templateId = null, context } = {}) {
  const { unitSymbols, catNodes, catById, tplById, tplByCategoryId, attrMap } = context || await loadFormContext();
  const appliedTemplates = [];
  const seenApplied = new Set();
  const branchFieldLists = [];
  const selectedChains = [];
  if (templateId && tplById.has(String(templateId))) {
    const direct = tplById.get(String(templateId));
    seenApplied.add(direct.id);
    appliedTemplates.push({ id: direct.id, name: direct.name, slug: direct.slug, categoryId: null });
    branchFieldLists.push(direct.fields.map((f) => toResolvedFieldFromTemplate(f, unitSymbols, null)));
  }

  for (const selectedId of categoryIds) {
    const rawChain = getCategoryAncestorChain(String(selectedId), catNodes);
    selectedChains.push(rawChain.length > 0 ? rawChain : [{ id: String(selectedId), parentId: null }]);
    const effective = sliceEffectiveCategoryChain(rawChain);
    const effectiveIds = effective.length > 0 ? effective.map((c) => c.id) : [String(selectedId)];
    branchFieldLists.push(
      collectBranchFields(effectiveIds, tplByCategoryId, catById, attrMap, unitSymbols, appliedTemplates, seenApplied),
    );
  }

  const { resolvedSpecDefaults, autoDeterminedSlugs } = resolveCategorySpecDefaults(selectedChains);
  return resolvedProductFormSchema.parse({
    appliedTemplates,
    fields: mergeResolvedFieldLists(branchFieldLists),
    ...(Object.keys(resolvedSpecDefaults).length > 0 ? { resolvedSpecDefaults } : {}),
    ...(autoDeterminedSlugs.length > 0 ? { autoDeterminedSlugs } : {}),
  });
}

module.exports = {
  assignTemplateCategories,
  buildPublicSpecMetadata,
  createTemplate,
  deleteTemplate,
  duplicateTemplate,
  getTemplateById,
  listTemplates,
  loadFormContext,
  resolveProductForm,
  updateTemplate,
};
