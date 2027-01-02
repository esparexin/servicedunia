const { findConditionalRuleCycle } = require('@servicedunia/contracts');
const QuoteCategory = require('../../models/quoteCategory.model');
const QuoteFormTemplate = require('../../models/quoteFormTemplate.model');
const QuoteMasterAttribute = require('../../models/quoteMasterAttribute.model');
const QuoteMasterModel = require('../../models/quoteMasterModel.model');
const QuoteMasterUnit = require('../../models/quoteMasterUnit.model');
const QuoteProduct = require('../../models/quoteProduct.model');
const { toMasterAttributeDto, toMasterModelDto, toMasterUnitDto } = require('./quoteMasterDto');

async function listUnits() {
  const rows = await QuoteMasterUnit.find().sort({ name: 1 }).lean();
  return rows.map(toMasterUnitDto);
}

async function createUnit(body) {
  const created = await QuoteMasterUnit.create(body);
  return toMasterUnitDto(created.toObject());
}

async function updateUnit(id, body) {
  const updated = await QuoteMasterUnit.findByIdAndUpdate(id, { $set: body }, { new: true, runValidators: true }).lean();
  return updated ? toMasterUnitDto(updated) : null;
}

async function deleteUnit(id) {
  const [attrRef, tplRef, prodRef] = await Promise.all([
    QuoteMasterAttribute.exists({ unitId: id }),
    QuoteFormTemplate.exists({ 'fields.unitIdOverride': id }),
    QuoteProduct.exists({ unitId: id, isDeleted: { $in: [false, true] } }),
  ]);
  if (attrRef || tplRef || prodRef) {
    throw Object.assign(new Error('Unit is referenced by attributes, templates, or products'), { status: 409 });
  }
  const deleted = await QuoteMasterUnit.findByIdAndDelete(id).lean();
  return deleted ? { id: String(deleted._id) } : null;
}

async function listModels() {
  const rows = await QuoteMasterModel.find().sort({ name: 1 }).lean();
  return rows.map(toMasterModelDto);
}

async function createModel(body) {
  const created = await QuoteMasterModel.create(body);
  return toMasterModelDto(created.toObject());
}

async function updateModel(id, body) {
  const updated = await QuoteMasterModel.findByIdAndUpdate(
    id,
    { $set: body },
    { new: true, runValidators: true },
  ).lean();
  return updated ? toMasterModelDto(updated) : null;
}

async function deleteModel(id) {
  const inUse = await QuoteProduct.exists({
    $or: [{ modelId: id }, { compatibleModelIds: id }],
    isDeleted: { $in: [false, true] },
  });
  if (inUse) {
    throw Object.assign(new Error('Master model is referenced by products and cannot be deleted'), { status: 409 });
  }
  const deleted = await QuoteMasterModel.findByIdAndDelete(id).lean();
  return deleted ? { id: String(deleted._id) } : null;
}

async function assertNoAttributeCycle(slug, conditionalRule) {
  if (!conditionalRule) return;
  const all = await QuoteMasterAttribute.find().select('slug conditionalRule').lean();
  const candidates = all.filter((a) => a.slug !== slug).map((a) => ({ slug: a.slug, conditionalRule: a.conditionalRule }));
  candidates.push({ slug, conditionalRule });
  const cycle = findConditionalRuleCycle(candidates);
  if (cycle) {
    throw Object.assign(new Error(`Conditional rule cycle detected (${cycle.join(' -> ')})`), { status: 400 });
  }
}

async function listAttributes() {
  const rows = await QuoteMasterAttribute.find().sort({ name: 1 }).lean();
  return rows.map(toMasterAttributeDto);
}

async function createAttribute(body) {
  await assertNoAttributeCycle(body.slug, body.conditionalRule);
  const created = await QuoteMasterAttribute.create(body);
  return toMasterAttributeDto(created.toObject());
}

async function updateAttribute(id, body) {
  const existing = await QuoteMasterAttribute.findById(id);
  if (!existing) return null;
  await assertNoAttributeCycle(body.slug || existing.slug, body.conditionalRule ?? existing.conditionalRule);
  Object.assign(existing, body);
  await existing.save();
  return toMasterAttributeDto(existing.toObject());
}

async function deleteAttribute(id) {
  const [catRef, tplRef] = await Promise.all([
    QuoteCategory.exists({ 'attributes.attributeId': id }),
    QuoteFormTemplate.exists({ 'fields.attributeId': id }),
  ]);
  if (catRef || tplRef) {
    throw Object.assign(new Error('Attribute is assigned to categories or form templates'), { status: 409 });
  }
  const deleted = await QuoteMasterAttribute.findByIdAndDelete(id).lean();
  return deleted ? { id: String(deleted._id) } : null;
}

async function listCategoryAttributes(categoryId) {
  const category = await QuoteCategory.findById(categoryId).lean();
  if (!category) return null;
  const attrIds = (category.attributes || []).map((a) => a.attributeId);
  const attrs = attrIds.length ? await QuoteMasterAttribute.find({ _id: { $in: attrIds } }).lean() : [];
  const attrMap = new Map(attrs.map((a) => [String(a._id), a]));
  return (category.attributes || [])
    .map((entry) => {
      const attr = attrMap.get(String(entry.attributeId));
      return attr
        ? {
            attributeId: String(entry.attributeId),
            isRequired: Boolean(entry.isRequired),
            sortOrder: entry.sortOrder ?? 0,
            attribute: toMasterAttributeDto(attr),
          }
        : null;
    })
    .filter(Boolean);
}

async function assignCategoryAttributes(categoryId, items) {
  const category = await QuoteCategory.findByIdAndUpdate(
    categoryId,
    { $set: { attributes: items } },
    { new: true, runValidators: true },
  );
  if (!category) return null;
  return listCategoryAttributes(categoryId);
}

module.exports = {
  assignCategoryAttributes,
  createAttribute,
  createModel,
  createUnit,
  deleteAttribute,
  deleteModel,
  deleteUnit,
  listAttributes,
  listCategoryAttributes,
  listModels,
  listUnits,
  updateAttribute,
  updateModel,
  updateUnit,
};
