const {
  CONTENT_STATUS,
  DEVICE_TYPES,
  adminQuoteCategoryCreateSchema,
  formTemplateCreateSchema,
  masterAttributeCreateSchema,
  masterUnitCreateSchema,
} = require('@servicedunia/contracts');

const MIGRATION_COLLECTIONS = ['units', 'attributes', 'brands', 'categories', 'templates', 'models', 'products'];

function toSlugSet(values) {
  if (values instanceof Set) return values;
  return new Set(
    (Array.isArray(values) ? values : [])
      .map((s) => String(s || '').trim().toLowerCase())
      .filter(Boolean),
  );
}

function isValidPublicImageUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (!host || host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0' || host === '::1') return false;
    return !host.endsWith('.example') && !host.endsWith('.local');
  } catch {
    return false;
  }
}

function cleanStr(val) {
  return typeof val === 'string' && val.trim() ? val.trim() : undefined;
}

function formatZodError(err) {
  return err.issues.map((i) => `${i.path.join('.') || 'root'}: ${i.message}`);
}

function validateUnitRecord(doc) {
  const payload = { name: doc.name, symbol: doc.symbol, slug: doc.slug };
  const parsed = masterUnitCreateSchema.safeParse(payload);
  return parsed.success ? { valid: true, errors: [], payload } : { valid: false, errors: formatZodError(parsed.error) };
}

function validateAttributeRecord(doc, mappedUnitId = null) {
  const payload = {
    name: doc.name,
    slug: doc.slug,
    valueType: doc.valueType || 'text',
    unitId: mappedUnitId,
    allowMultiple: Boolean(doc.allowMultiple),
    options: (doc.options || []).map((o) => ({ value: o.value, label: o.label })),
    conditionalRule: doc.conditionalRule || null,
    ...(doc.minValue != null ? { minValue: doc.minValue } : {}),
    ...(doc.maxValue != null ? { maxValue: doc.maxValue } : {}),
    ...(doc.stepValue != null ? { stepValue: doc.stepValue } : {}),
    ...(cleanStr(doc.validationRegex) ? { validationRegex: cleanStr(doc.validationRegex) } : {}),
    ...(cleanStr(doc.displayGroup) ? { displayGroup: cleanStr(doc.displayGroup) } : {}),
    isSearchable: doc.isSearchable !== false,
    isFilterable: doc.isFilterable !== false,
    isDisplayable: doc.isDisplayable !== false,
    schemaVersion: doc.schemaVersion || 1,
  };
  const parsed = masterAttributeCreateSchema.safeParse(payload);
  return parsed.success ? { valid: true, errors: [], payload } : { valid: false, errors: formatZodError(parsed.error) };
}

function sanitizeSeo(seo) {
  if (!seo || typeof seo !== 'object') return undefined;
  const out = {};
  for (const k of ['metaTitle', 'metaDescription', 'canonicalUrl', 'ogTitle', 'ogDescription']) {
    if (cleanStr(seo[k])) out[k] = cleanStr(seo[k]);
  }
  if (Array.isArray(seo.keywords) && seo.keywords.length > 0) out.keywords = seo.keywords.filter(Boolean);
  if (isValidPublicImageUrl(seo.ogImage)) out.ogImage = seo.ogImage.trim();
  return Object.keys(out).length > 0 ? out : undefined;
}

function validateCategoryRecord(doc, { mappedParentId = null, targetStatus } = {}) {
  const errors = [];
  if (doc.imageUrl && !isValidPublicImageUrl(doc.imageUrl)) {
    errors.push(`Invalid or non-HTTPS category imageUrl: ${doc.imageUrl}`);
  }
  const status = targetStatus || doc.status || CONTENT_STATUS.DRAFT;
  const seo = sanitizeSeo(doc.seo);
  const payload = {
    name: doc.name,
    slug: doc.slug,
    parentId: mappedParentId,
    ...(cleanStr(doc.description) ? { description: cleanStr(doc.description) } : {}),
    ...(cleanStr(doc.imageUrl) ? { imageUrl: cleanStr(doc.imageUrl) } : {}),
    ...(cleanStr(doc.imageAlt) ? { imageAlt: cleanStr(doc.imageAlt) } : {}),
    ...(seo ? { seo } : {}),
    displayOrder: doc.displayOrder ?? 0,
    ...(doc.inheritParentAttributes === false ? { inheritParentAttributes: false } : {}),
    ...(doc.specDefaults && Object.keys(doc.specDefaults).length > 0 ? { specDefaults: doc.specDefaults } : {}),
    status,
  };
  const parsed = adminQuoteCategoryCreateSchema.safeParse(payload);
  if (!parsed.success) errors.push(...formatZodError(parsed.error));
  return { valid: errors.length === 0, errors, payload };
}

function validateTemplateRecord(doc, { mappedAttrIds, mappedUnitIds, mappedCatIds }) {
  const errors = [];
  const fields = [];
  for (const f of doc.fields || []) {
    const attributeId = mappedAttrIds.get(String(f.attributeId));
    if (!attributeId) {
      errors.push(`Template "${doc.slug}" references unknown attributeId ${f.attributeId}`);
      continue;
    }
    const unitIdOverride = f.unitIdOverride ? mappedUnitIds.get(String(f.unitIdOverride)) || null : null;
    fields.push({
      attributeId: String(attributeId),
      section: f.section === 'additional' ? 'additional' : 'essential',
      isRequired: Boolean(f.isRequired),
      sortOrder: f.sortOrder ?? 0,
      defaultValue: f.defaultValue ?? null,
      labelOverride: cleanStr(f.labelOverride) || null,
      unitIdOverride: unitIdOverride ? String(unitIdOverride) : null,
      optionsOverride: Array.isArray(f.optionsOverride) ? f.optionsOverride : null,
      conditionalRuleOverride: f.conditionalRuleOverride || null,
      isVariantOption: Boolean(f.isVariantOption),
    });
  }
  const categoryIds = (doc.assignedCategoryIds || []).map((id) => mappedCatIds.get(String(id))).filter(Boolean).map(String);
  const payload = { name: doc.name, slug: doc.slug, description: cleanStr(doc.description) || null, fields, categoryIds };
  const parsed = formTemplateCreateSchema.safeParse(payload);
  if (!parsed.success) errors.push(...formatZodError(parsed.error));
  return { valid: errors.length === 0, errors, payload };
}

function buildBrandCreateDoc(sb, id) {
  return {
    _id: id,
    name: sb.name,
    slug: sb.slug,
    deviceTypes: Array.isArray(sb.deviceTypes) && sb.deviceTypes.length > 0 ? sb.deviceTypes : [DEVICE_TYPES.CCTV],
    aliases: sb.aliases || [],
    parentBrandSlug: sb.parentBrandSlug || '',
    relationshipNote: sb.relationshipNote || '',
    deskEnabled: false,
    publicStatus: CONTENT_STATUS.DRAFT,
    slugLocked: false,
  };
}

function buildBrandMergePatch(sb, match) {
  const mergedTypes = Array.from(new Set([...(match.deviceTypes || []), ...(sb.deviceTypes || []).filter((t) => t === DEVICE_TYPES.CCTV)]));
  const mergedAliases = Array.from(new Set([...(match.aliases || []), ...(sb.aliases || [])]));
  if (mergedTypes.length <= (match.deviceTypes || []).length && mergedAliases.length <= (match.aliases || []).length) {
    return null;
  }
  return {
    before: { deviceTypes: [...(match.deviceTypes || [])], aliases: [...(match.aliases || [])] },
    patch: { deviceTypes: mergedTypes, aliases: mergedAliases },
  };
}

module.exports = {
  MIGRATION_COLLECTIONS,
  toSlugSet,
  cleanStr,
  formatZodError,
  isValidPublicImageUrl,
  buildBrandCreateDoc,
  buildBrandMergePatch,
  validateUnitRecord,
  validateAttributeRecord,
  validateCategoryRecord,
  validateTemplateRecord,
};
