const {
  QUOTE_PRODUCT_IMAGE_LIMITS,
  cleanSpecificationsForSave,
  filterReachablePublishedCategories,
  quoteProductImportRowInputSchema,
  quoteProductImportUpdateSchema,
  quoteSlugify,
  resolveCanonicalQuoteBrand,
  validateSpecificationsAgainstFields,
} = require('@servicedunia/contracts');
const { CONTENT_STATUS, ROLES } = require('../../constants');
const DeviceBrand = require('../../models/deviceBrand.model');
const QuoteCategory = require('../../models/quoteCategory.model');
const QuoteMasterUnit = require('../../models/quoteMasterUnit.model');
const { getRowParseErrors, normalizeImportRow, parseSpecJsonColumn } = require('./quoteCsvFields');
const { resolveProductForm } = require('./quoteFormTemplates.service');

async function loadImportCatalogContext() {
  const [categories, brands, units] = await Promise.all([
    QuoteCategory.find().select('_id name slug parentId status').lean(),
    DeviceBrand.find().select('_id name slug aliases publicStatus isDeleted').lean(),
    QuoteMasterUnit.find().select('_id name symbol slug').lean(),
  ]);
  const reachablePublishedIds = new Set(
    filterReachablePublishedCategories(
      categories
        .filter((c) => c.status === CONTENT_STATUS.PUBLISHED)
        .map((c) => ({ id: String(c._id), parentId: c.parentId ? String(c.parentId) : null })),
    ).map((c) => c.id),
  );
  const catById = new Map(categories.map((c) => [String(c._id), c]));
  const catBySlug = new Map(categories.map((c) => [c.slug, c]));
  const catByName = new Map(categories.map((c) => [c.name.trim().toLowerCase(), c]));
  const brandBySlug = new Map();
  const brandByName = new Map();
  for (const b of brands) {
    if (b.isDeleted) continue;
    brandBySlug.set(b.slug, b);
    brandByName.set(b.name.trim().toLowerCase(), b);
    for (const alias of b.aliases || []) {
      const key = String(alias).trim().toLowerCase();
      if (key && !brandByName.has(key)) brandByName.set(key, b);
    }
  }
  const unitById = new Map((units || []).map((u) => [String(u._id), u]));
  return { catById, catBySlug, catByName, reachablePublishedIds, brandBySlug, brandByName, unitById };
}

function resolveCategoryMatch(categoryName, ctx) {
  if (!categoryName || !ctx) return null;
  const slug = quoteSlugify(categoryName);
  return (slug ? ctx.catBySlug.get(slug) : null) || ctx.catByName.get(categoryName.trim().toLowerCase()) || null;
}

function resolveBrandMatch(brandName, ctx) {
  if (!brandName || !ctx) return null;
  const resolved = resolveCanonicalQuoteBrand(brandName);
  if (resolved.status === 'canonical' || resolved.status === 'alias') {
    return ctx.brandBySlug.get(resolved.brand.slug) || ctx.brandByName.get(resolved.brand.name.toLowerCase()) || null;
  }
  const slug = quoteSlugify(brandName);
  return (slug ? ctx.brandBySlug.get(slug) : null) || ctx.brandByName.get(brandName.trim().toLowerCase()) || null;
}

async function validateImportCatalogRules({ rowNumber, norm, mode, match, targetStatus, catalogCtx, relContext }) {
  const errors = [];
  const allCatNames = [norm.categoryName, ...(norm.additionalCategoryNames || [])].filter(Boolean);
  const resolvedCats = [];
  const seenCatIds = new Set();
  for (const name of allCatNames) {
    const cat = resolveCategoryMatch(name, catalogCtx);
    if (cat) {
      const id = String(cat._id);
      if (!seenCatIds.has(id)) {
        seenCatIds.add(id);
        resolvedCats.push(cat);
      }
    }
    if (targetStatus === CONTENT_STATUS.PUBLISHED) {
      if (!cat) errors.push({ rowNumber, field: 'categoryName', reason: `Category "${name}" does not exist` });
      else if (!catalogCtx?.reachablePublishedIds?.has(String(cat._id))) {
        errors.push({ rowNumber, field: 'categoryName', reason: `Category "${cat.name}" and its parent categories must be PUBLISHED before publishing products` });
      }
    }
  }
  if (targetStatus === CONTENT_STATUS.PUBLISHED && allCatNames.length === 0) {
    if (mode === 'create_only') {
      errors.push({ rowNumber, field: 'categoryName', reason: 'Published products require a PUBLISHED category_name' });
    } else if (!(match?.product?.categoryIds || []).some((cid) => catalogCtx?.reachablePublishedIds?.has(String(cid)))) {
      errors.push({ rowNumber, field: 'categoryName', reason: 'Published product has no reachable PUBLISHED category assigned' });
    }
  }
  if (targetStatus === CONTENT_STATUS.PUBLISHED && norm.brandName) {
    const resolved = resolveCanonicalQuoteBrand(norm.brandName);
    if (resolved.status !== 'ambiguous' && !resolveBrandMatch(norm.brandName, catalogCtx)) {
      errors.push({ rowNumber, field: 'brandName', reason: `Brand "${norm.brandName}" does not exist in catalogue for PUBLISHED import` });
    }
  }
  if (norm.unitId && catalogCtx && !catalogCtx.unitById.has(norm.unitId)) {
    errors.push({ rowNumber, field: 'unitId', reason: `Unit ID "${norm.unitId}" does not exist` });
  }
  if (mode === 'create_only' && norm.brandName && norm.mpn && catalogCtx && relContext?.byBrandMpn) {
    const bDoc = resolveBrandMatch(norm.brandName, catalogCtx);
    const key = bDoc ? `${String(bDoc._id)}::${norm.mpn.trim().toLowerCase()}` : null;
    if (key && relContext.byBrandMpn.has(key)) {
      errors.push({ rowNumber, field: 'mpn', reason: `Product with MPN "${norm.mpn}" already exists for brand "${norm.brandName}"` });
    }
  }

  let cleanedSpecifications;
  if (norm.specifications !== undefined || targetStatus === CONTENT_STATUS.PUBLISHED) {
    const existingCatIds = (match?.product?.categoryIds || []).map((cid) => String(cid));
    const catIds = resolvedCats.length > 0
      ? (mode === 'update_existing'
          ? [...resolvedCats.map((c) => String(c._id)), ...existingCatIds.filter((id) => !seenCatIds.has(id))]
          : resolvedCats.map((c) => String(c._id)))
      : existingCatIds;
    const templateId = match?.product?.templateId ? String(match.product.templateId) : null;
    const rawSpecs = norm.specifications !== undefined ? norm.specifications : (match?.product?.specifications || {});
    const resolvedForm = await resolveProductForm({ categoryIds: catIds, templateId });
    const fields = resolvedForm.fields || [];
    const mergedSpecs = { ...(resolvedForm.resolvedSpecDefaults || {}), ...(rawSpecs || {}) };
    cleanedSpecifications = cleanSpecificationsForSave(mergedSpecs, fields);
    const specErr = validateSpecificationsAgainstFields(fields, cleanedSpecifications, {
      enforceRequired: targetStatus === CONTENT_STATUS.PUBLISHED,
    });
    if (specErr) errors.push({ rowNumber, field: 'specifications', reason: specErr });
  }

  return { errors, cleanedSpecifications };
}

function findMatchingProduct(norm, byId, bySlug, bySku) {
  if (norm.variantId) {
    for (const prod of byId.values()) {
      const variant = (prod.variants || []).find((v) => String(v._id) === norm.variantId);
      if (variant) return { product: prod, variant };
    }
  }
  if (norm.productId && byId.has(norm.productId)) return { product: byId.get(norm.productId), variant: null };
  if (norm.slug && bySlug.has(norm.slug)) return { product: bySlug.get(norm.slug), variant: null };
  if (norm.sku && bySku.has(norm.sku)) return bySku.get(norm.sku);
  return null;
}

function validateImportRow(rowNumber, norm, mode, match, actor, ctx = {}) {
  const errors = [];
  for (const pe of getRowParseErrors(norm)) errors.push({ rowNumber, ...pe });
  const schema = mode === 'update_existing' ? quoteProductImportUpdateSchema : quoteProductImportRowInputSchema;
  const parsed = schema.safeParse(norm);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      errors.push({ rowNumber, field: issue.path.join('.') || 'row', reason: issue.message });
    }
  }
  if (mode === 'create_only' && match) errors.push({ rowNumber, field: 'slug', reason: `Product "${norm.slug || norm.sku}" already exists` });
  if (mode === 'update_existing' && !match) errors.push({ rowNumber, field: 'productId', reason: 'Matching product/variant not found for update' });
  if (ctx.duplicateSlugRow) errors.push({ rowNumber, field: 'slug', reason: `Duplicate slug "${norm.slug}" already appears in row #${ctx.duplicateSlugRow}` });
  if (ctx.duplicateSkuRow) errors.push({ rowNumber, field: 'sku', reason: `Duplicate SKU "${norm.sku}" already appears in row #${ctx.duplicateSkuRow}` });
  if (ctx.duplicateMpnRow) errors.push({ rowNumber, field: 'mpn', reason: `Duplicate MPN "${norm.mpn}" for brand already appears in row #${ctx.duplicateMpnRow}` });
  if (norm.brandName) {
    const resolved = resolveCanonicalQuoteBrand(norm.brandName);
    if (resolved.status === 'ambiguous') errors.push({ rowNumber, field: 'brandName', reason: resolved.reason });
  }
  const targetStatus = norm.status || match?.product?.status || CONTENT_STATUS.DRAFT;
  if (targetStatus === CONTENT_STATUS.PUBLISHED && actor?.role !== ROLES.SUPER_ADMIN) {
    errors.push({ rowNumber, field: 'status', reason: 'Only Super Admin may import or publish PUBLISHED products' });
  }
  const imgCount = norm.imageUrls?.length ?? match?.product?.images?.length ?? 0;
  if (norm.imageAltTexts && norm.imageAltTexts.length > imgCount) {
    errors.push({ rowNumber, field: 'imageAltTexts', reason: 'image_alt_texts has more entries than images' });
  }
  if (norm.imageRights && norm.imageRights.length > imgCount) {
    errors.push({ rowNumber, field: 'imageRights', reason: 'image_rights has more entries than images' });
  }
  for (const rel of norm.relationships || []) {
    const selfSlug = norm.slug || match?.product?.slug;
    if (selfSlug && rel.targetSlug === selfSlug) errors.push({ rowNumber, field: 'relationships', reason: `Product "${selfSlug}" cannot reference itself` });
    else if (ctx.knownTargetSlugs && !ctx.knownTargetSlugs.has(rel.targetSlug)) {
      errors.push({ rowNumber, field: 'relationships', reason: `Relationship target "${rel.targetSlug}" not found in catalogue or batch` });
    }
  }
  const { MIN_FOR_PUBLISHED, MAX_PER_PRODUCT } = QUOTE_PRODUCT_IMAGE_LIMITS;
  if (targetStatus === CONTENT_STATUS.PUBLISHED && (imgCount < MIN_FOR_PUBLISHED || imgCount > MAX_PER_PRODUCT)) {
    errors.push({ rowNumber, field: 'status', reason: `Published products require ${MIN_FOR_PUBLISHED}-${MAX_PER_PRODUCT} images` });
  }
  return errors;
}

module.exports = {
  findMatchingProduct,
  loadImportCatalogContext,
  normalizeImportRow,
  parseSpecJsonColumn,
  validateImportCatalogRules,
  validateImportRow,
};
