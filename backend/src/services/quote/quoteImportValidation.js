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
const { parsePaiseField } = require('./quoteCsv.service');
const { resolveProductForm } = require('./quoteFormTemplates.service');

function pick(raw, ...keys) {
  for (const key of keys) {
    if (raw[key]?.trim()) return raw[key].trim();
  }
  return undefined;
}

function normalizeStatusInput(rawStatus) {
  if (!rawStatus) return undefined;
  const upper = rawStatus.trim().toUpperCase();
  if (upper === 'ACTIVE' || upper === 'PUBLISHED') return CONTENT_STATUS.PUBLISHED;
  if (upper === 'ARCHIVED' || upper === 'INACTIVE') return CONTENT_STATUS.ARCHIVED;
  if (upper === 'DRAFT') return CONTENT_STATUS.DRAFT;
  return rawStatus.trim();
}

function parseSpecJsonColumn(rawValue) {
  if (rawValue === undefined || rawValue === null) return { value: undefined };
  const trimmed = String(rawValue).trim();
  if (!trimmed) return { value: undefined };
  try {
    const parsed = JSON.parse(trimmed);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { error: 'specifications must be a JSON object' };
    }
    return { value: parsed };
  } catch {
    return { error: 'specifications must contain valid JSON' };
  }
}

async function loadImportCatalogContext() {
  const [categories, brands] = await Promise.all([
    QuoteCategory.find().select('_id name slug parentId status').lean(),
    DeviceBrand.find().select('_id name slug aliases publicStatus isDeleted').lean(),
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
  return { catById, catBySlug, catByName, reachablePublishedIds, brandBySlug, brandByName };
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

async function validateImportCatalogRules({ rowNumber, norm, mode, match, targetStatus, catalogCtx }) {
  const errors = [];
  const cat = norm.categoryName ? resolveCategoryMatch(norm.categoryName, catalogCtx) : null;

  if (targetStatus === CONTENT_STATUS.PUBLISHED) {
    if (norm.categoryName) {
      if (!cat) {
        errors.push({ rowNumber, field: 'categoryName', reason: `Category "${norm.categoryName}" does not exist` });
      } else if (!catalogCtx?.reachablePublishedIds?.has(String(cat._id))) {
        errors.push({ rowNumber, field: 'categoryName', reason: `Category "${cat.name}" and its parent categories must be PUBLISHED before publishing products` });
      }
    } else if (mode === 'create_only') {
      errors.push({ rowNumber, field: 'categoryName', reason: 'Published products require a PUBLISHED category_name' });
    } else {
      const hasPublishedCat = (match?.product?.categoryIds || []).some(
        (cid) => catalogCtx?.reachablePublishedIds?.has(String(cid)),
      );
      if (!hasPublishedCat) {
        errors.push({ rowNumber, field: 'categoryName', reason: 'Published product has no reachable PUBLISHED category assigned' });
      }
    }

    if (norm.brandName) {
      const resolved = resolveCanonicalQuoteBrand(norm.brandName);
      if (resolved.status !== 'ambiguous' && !resolveBrandMatch(norm.brandName, catalogCtx)) {
        errors.push({ rowNumber, field: 'brandName', reason: `Brand "${norm.brandName}" does not exist in catalogue for PUBLISHED import` });
      }
    }
  }

  let cleanedSpecifications;
  if (norm.specifications !== undefined || targetStatus === CONTENT_STATUS.PUBLISHED) {
    const existingCatIds = (match?.product?.categoryIds || []).map((cid) => String(cid));
    const categoryIds = cat
      ? mode === 'update_existing'
        ? [String(cat._id), ...existingCatIds.filter((id) => id !== String(cat._id))]
        : [String(cat._id)]
      : existingCatIds;
    const templateId = match?.product?.templateId ? String(match.product.templateId) : null;
    const rawSpecs = norm.specifications !== undefined ? norm.specifications : (match?.product?.specifications || {});
    const { fields } = await resolveProductForm({ categoryIds, templateId });
    cleanedSpecifications = cleanSpecificationsForSave(rawSpecs, fields);
    const specErr = validateSpecificationsAgainstFields(fields, cleanedSpecifications, {
      enforceRequired: targetStatus === CONTENT_STATUS.PUBLISHED,
    });
    if (specErr) errors.push({ rowNumber, field: 'specifications', reason: specErr });
  }

  return { errors, cleanedSpecifications };
}

function normalizeImportRow(raw) {
  const imageRaw = pick(raw, 'image_urls', 'images', 'image_url');
  const name = pick(raw, 'name', 'Name', 'product_name', 'Product Name');
  const mrpPaise =
    parsePaiseField(raw.mrp_paise, false) ?? parsePaiseField(raw.mrp_rupees ?? raw.mrp, true);
  const sellingPricePaise =
    parsePaiseField(raw.selling_price_paise ?? raw.offer_price_paise, false) ??
    parsePaiseField(raw.selling_price_rupees ?? raw.selling_price, true);
  const specRaw = pick(raw, 'specifications', 'Specifications');
  const parsedSpec = specRaw ? parseSpecJsonColumn(specRaw) : undefined;

  const normalized = {
    rowType: pick(raw, 'row_type')?.toLowerCase(),
    productId: pick(raw, 'product_id')?.toLowerCase(),
    variantId: pick(raw, 'variant_id')?.toLowerCase(),
    sku: pick(raw, 'sku', 'SKU'),
    name,
    slug: pick(raw, 'slug', 'Slug') || (name ? quoteSlugify(name) : undefined),
    brandName: pick(raw, 'brand_name', 'brand', 'Brand'),
    categoryName: pick(raw, 'category_name', 'category', 'Category'),
    productRole: pick(raw, 'product_role', 'role')?.toLowerCase(),
    model: pick(raw, 'model', 'Model'),
    mpn: pick(raw, 'mpn', 'MPN'),
    barcode: pick(raw, 'barcode', 'Barcode'),
    gtin: pick(raw, 'gtin', 'GTIN'),
    description: pick(raw, 'description', 'Description'),
    specifications: parsedSpec ? (parsedSpec.error ? specRaw : parsedSpec.value) : undefined,
    status: normalizeStatusInput(pick(raw, 'status', 'Status')),
    mrpPaise,
    sellingPricePaise,
    imageUrls: imageRaw ? imageRaw.split('|').map((u) => u.trim()).filter(Boolean) : undefined,
  };
  return Object.fromEntries(Object.entries(normalized).filter(([, v]) => v !== undefined));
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

function validateImportRow(rowNumber, norm, mode, match, actor) {
  const errors = [];
  const schema = mode === 'update_existing' ? quoteProductImportUpdateSchema : quoteProductImportRowInputSchema;
  const parsed = schema.safeParse(norm);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      errors.push({ rowNumber, field: issue.path.join('.') || 'row', reason: issue.message });
    }
  }
  if (mode === 'create_only' && match) {
    errors.push({ rowNumber, field: 'slug', reason: `Product "${norm.slug || norm.sku}" already exists` });
  }
  if (mode === 'update_existing' && !match) {
    errors.push({ rowNumber, field: 'productId', reason: 'Matching product/variant not found for update' });
  }
  if (norm.brandName) {
    const resolved = resolveCanonicalQuoteBrand(norm.brandName);
    if (resolved.status === 'ambiguous') errors.push({ rowNumber, field: 'brandName', reason: resolved.reason });
  }
  const targetStatus = norm.status || match?.product?.status || CONTENT_STATUS.DRAFT;
  if (targetStatus === CONTENT_STATUS.PUBLISHED && actor?.role !== ROLES.SUPER_ADMIN) {
    errors.push({ rowNumber, field: 'status', reason: 'Only Super Admin may import or publish PUBLISHED products' });
  }
  const imgCount = norm.imageUrls?.length ?? match?.product?.images?.length ?? 0;
  const { MIN_FOR_PUBLISHED, MAX_PER_PRODUCT } = QUOTE_PRODUCT_IMAGE_LIMITS;
  if (targetStatus === CONTENT_STATUS.PUBLISHED && (imgCount < MIN_FOR_PUBLISHED || imgCount > MAX_PER_PRODUCT)) {
    errors.push({
      rowNumber,
      field: 'status',
      reason:
        MIN_FOR_PUBLISHED > 0
          ? `Published products require ${MIN_FOR_PUBLISHED}-${MAX_PER_PRODUCT} images`
          : `Published products cannot exceed ${MAX_PER_PRODUCT} images`,
    });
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
