const {
  QUOTE_PRODUCT_IMAGE_LIMITS,
  quoteImportBatchResponseSchema,
  quoteImportPreviewResponseSchema,
  quoteProductImportRowInputSchema,
  quoteProductImportUpdateSchema,
  quoteSlugify,
  resolveCanonicalQuoteBrand,
} = require('@servicedunia/contracts');
const { CONTENT_STATUS, ROLES } = require('../../constants');
const QuoteImportBatch = require('../../models/quoteImportBatch.model');
const QuoteImportRow = require('../../models/quoteImportRow.model');
const QuoteProduct = require('../../models/quoteProduct.model');
const { parseCsvRecords, parsePaiseField } = require('./quoteCsv.service');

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

function normalizeImportRow(raw) {
  const imageRaw = pick(raw, 'image_urls', 'images', 'image_url');
  const name = pick(raw, 'name', 'Name', 'product_name', 'Product Name');
  const mrpPaise =
    parsePaiseField(raw.mrp_paise, false) ?? parsePaiseField(raw.mrp_rupees ?? raw.mrp, true);
  const sellingPricePaise =
    parsePaiseField(raw.selling_price_paise ?? raw.offer_price_paise, false) ??
    parsePaiseField(raw.selling_price_rupees ?? raw.selling_price, true);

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
    if (resolved.status === 'ambiguous') {
      errors.push({ rowNumber, field: 'brandName', reason: resolved.reason });
    }
  }
  const targetStatus = norm.status || match?.product?.status || CONTENT_STATUS.DRAFT;
  if (targetStatus === CONTENT_STATUS.PUBLISHED && actor?.role !== ROLES.SUPER_ADMIN) {
    errors.push({ rowNumber, field: 'status', reason: 'Only Super Admin may import or publish PUBLISHED products' });
  }
  const imgCount = norm.imageUrls?.length ?? match?.product?.images?.length ?? 0;
  if (
    targetStatus === CONTENT_STATUS.PUBLISHED &&
    (imgCount < QUOTE_PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED || imgCount > QUOTE_PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT)
  ) {
    errors.push({
      rowNumber,
      field: 'status',
      reason: `Published products require ${QUOTE_PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED}-${QUOTE_PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT} images`,
    });
  }
  return errors;
}

async function previewProductImport({ csvContent, mode, fileName, actor, idempotencyKey }) {
  if (idempotencyKey) {
    const existing = await QuoteImportBatch.findOne({ idempotencyKey }).lean();
    if (existing) {
      const existingRows = await QuoteImportRow.find({ batchId: existing._id }).sort({ rowNumber: 1 }).lean();
      return quoteImportPreviewResponseSchema.parse({
        batchId: String(existing._id),
        mode: existing.mode,
        totalRows: existing.totalRows,
        validRows: existing.validRows,
        invalidRows: existing.invalidRows,
        errors: existingRows.flatMap((r) => r.errors || []),
        previewRows: existingRows.map((r) => r.rawData || {}),
      });
    }
  }
  const records = parseCsvRecords(csvContent);
  if (records.length === 0) throw Object.assign(new Error('CSV contains no data rows'), { status: 400 });
  if (records.length > 500) throw Object.assign(new Error('Import limited to 500 rows per batch'), { status: 400 });

  const normalizedRows = records.map(normalizeImportRow);
  const objectIdRe = /^[0-9a-f]{24}$/i;
  const ids = normalizedRows.map((r) => r.productId).filter((v) => v && objectIdRe.test(v));
  const variantIds = normalizedRows.map((r) => r.variantId).filter((v) => v && objectIdRe.test(v));
  const slugs = normalizedRows.map((r) => r.slug).filter(Boolean);
  const skus = normalizedRows.map((r) => r.sku).filter(Boolean);
  const lookupOr = [
    ...(ids.length > 0 ? [{ _id: { $in: ids } }] : []),
    ...(variantIds.length > 0 ? [{ 'variants._id': { $in: variantIds } }] : []),
    ...(slugs.length > 0 ? [{ slug: { $in: slugs } }] : []),
    ...(skus.length > 0 ? [{ 'variants.sku': { $in: skus } }] : []),
  ];
  const matchedProducts =
    lookupOr.length > 0
      ? await QuoteProduct.find({ $or: lookupOr }).select('_id slug status images variants._id variants.sku').lean()
      : [];
  const byId = new Map(matchedProducts.map((p) => [String(p._id), p]));
  const bySlug = new Map(matchedProducts.map((p) => [p.slug, p]));
  const bySku = new Map();
  for (const p of matchedProducts) {
    for (const v of p.variants || []) {
      if (v.sku) bySku.set(v.sku, { product: p, variant: v });
    }
  }

  const batch = await QuoteImportBatch.create({
    mode,
    status: 'previewing',
    fileName: fileName || 'import.csv',
    totalRows: records.length,
    validRows: 0,
    invalidRows: 0,
    appliedRows: 0,
    ...(idempotencyKey ? { idempotencyKey } : {}),
    ...(actor?._id ? { createdBy: actor._id } : {}),
  });

  let validRows = 0;
  let invalidRows = 0;
  const rowDocs = [];
  normalizedRows.forEach((norm, idx) => {
    const rowNumber = idx + 1;
    const match = findMatchingProduct(norm, byId, bySlug, bySku);
    const errors = validateImportRow(rowNumber, norm, mode, match, actor);
    const status = errors.length > 0 ? 'invalid' : 'valid';
    if (status === 'valid') validRows += 1;
    else invalidRows += 1;
    const resolvedVariantId = match?.variant?._id ? String(match.variant._id) : norm.variantId || undefined;
    rowDocs.push({
      batchId: batch._id,
      rowNumber,
      ...(match?.product?._id ? { productId: match.product._id } : {}),
      rawData: { ...norm, ...(resolvedVariantId ? { _variantId: resolvedVariantId } : {}) },
      status,
      ...(errors.length > 0 ? { errors } : {}),
    });
  });

  const savedRows = await QuoteImportRow.insertMany(rowDocs);
  batch.validRows = validRows;
  batch.invalidRows = invalidRows;
  await batch.save();

  return quoteImportPreviewResponseSchema.parse({
    batchId: String(batch._id),
    mode: batch.mode,
    totalRows: batch.totalRows,
    validRows,
    invalidRows,
    errors: savedRows.flatMap((r) => r.errors || []),
    previewRows: savedRows.map((r) => r.rawData || {}),
  });
}

const toBatchDto = (doc) =>
  quoteImportBatchResponseSchema.parse({
    id: String(doc._id),
    templateVersion: doc.templateVersion || 'v2',
    mode: doc.mode,
    status: doc.status,
    fileName: doc.fileName ?? null,
    totalRows: doc.totalRows,
    validRows: doc.validRows,
    invalidRows: doc.invalidRows,
    appliedRows: doc.appliedRows,
    createdAt: new Date(doc.createdAt).toISOString(),
    updatedAt: new Date(doc.updatedAt).toISOString(),
  });

const toRowDto = (doc) => ({
  id: String(doc._id),
  batchId: String(doc.batchId),
  rowNumber: doc.rowNumber,
  status: doc.status,
  rawData: doc.rawData,
  errors: doc.errors ?? null,
});

module.exports = { previewProductImport, toBatchDto, toRowDto };
