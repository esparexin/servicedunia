const {
  formTemplateDtoSchema,
  masterAttributeDtoSchema,
  masterModelDtoSchema,
  masterUnitDtoSchema,
} = require('@servicedunia/contracts');

const toIso = (val) => (val ? new Date(val).toISOString() : new Date().toISOString());

function toMasterUnitDto(doc) {
  return masterUnitDtoSchema.parse({
    id: String(doc._id),
    name: doc.name,
    symbol: doc.symbol,
    slug: doc.slug,
    createdAt: toIso(doc.createdAt),
    updatedAt: toIso(doc.updatedAt),
  });
}

function toMasterModelDto(doc) {
  return masterModelDtoSchema.parse({
    id: String(doc._id),
    brandId: doc.brandId ? String(doc.brandId) : null,
    categoryId: doc.categoryId ? String(doc.categoryId) : null,
    name: doc.name,
    slug: doc.slug,
    modelNumber: doc.modelNumber ?? null,
    ...(doc.mpn ? { mpn: doc.mpn } : {}),
    ...(doc.barcode ? { barcode: doc.barcode } : {}),
    ...(doc.gtin ? { gtin: doc.gtin } : {}),
    createdAt: toIso(doc.createdAt),
    updatedAt: toIso(doc.updatedAt),
  });
}

function toMasterAttributeDto(doc) {
  return masterAttributeDtoSchema.parse({
    id: String(doc._id),
    name: doc.name,
    slug: doc.slug,
    valueType: doc.valueType,
    unitId: doc.unitId ? String(doc.unitId) : null,
    allowMultiple: Boolean(doc.allowMultiple),
    options: Array.isArray(doc.options) ? doc.options : [],
    conditionalRule: doc.conditionalRule ?? null,
    ...(doc.minValue !== undefined && doc.minValue !== null ? { minValue: doc.minValue } : {}),
    ...(doc.maxValue !== undefined && doc.maxValue !== null ? { maxValue: doc.maxValue } : {}),
    ...(doc.stepValue !== undefined && doc.stepValue !== null ? { stepValue: doc.stepValue } : {}),
    ...(doc.validationRegex ? { validationRegex: doc.validationRegex } : {}),
    ...(doc.displayGroup ? { displayGroup: doc.displayGroup } : {}),
    isSearchable: doc.isSearchable !== false,
    isFilterable: doc.isFilterable !== false,
    isDisplayable: doc.isDisplayable !== false,
    schemaVersion: doc.schemaVersion ?? 1,
    createdAt: toIso(doc.createdAt),
    updatedAt: toIso(doc.updatedAt),
  });
}

function toFormTemplateDto(doc, attributeMap) {
  const sorted = [...(doc.fields || [])].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
  return formTemplateDtoSchema.parse({
    id: String(doc._id),
    name: doc.name,
    slug: doc.slug,
    description: doc.description ?? null,
    isActive: doc.isActive !== false,
    schemaVersion: doc.schemaVersion ?? 1,
    fields: sorted
      .map((field) => {
        const attr = attributeMap.get(String(field.attributeId));
        if (!attr) return null;
        return {
          id: String(field._id),
          templateId: String(doc._id),
          attributeId: String(field.attributeId),
          section: field.section || 'essential',
          isRequired: Boolean(field.isRequired),
          sortOrder: field.sortOrder ?? 0,
          defaultValue: field.defaultValue ?? null,
          labelOverride: field.labelOverride ?? null,
          unitIdOverride: field.unitIdOverride ? String(field.unitIdOverride) : null,
          optionsOverride: field.optionsOverride ?? null,
          conditionalRuleOverride: field.conditionalRuleOverride ?? null,
          isVariantOption: Boolean(field.isVariantOption),
          attribute: toMasterAttributeDto(attr),
        };
      })
      .filter(Boolean),
    assignedCategoryIds: (doc.assignedCategoryIds || []).map((id) => String(id)),
    createdAt: toIso(doc.createdAt),
    updatedAt: toIso(doc.updatedAt),
  });
}

module.exports = {
  toFormTemplateDto,
  toMasterAttributeDto,
  toMasterModelDto,
  toMasterUnitDto,
};
