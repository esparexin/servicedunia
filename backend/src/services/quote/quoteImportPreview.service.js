const {
  quoteImportBatchResponseSchema,
  quoteImportPreviewResponseSchema,
  quoteImportRowDtoSchema,
} = require('@servicedunia/contracts');
const { CONTENT_STATUS } = require('../../constants');
const QuoteImportBatch = require('../../models/quoteImportBatch.model');
const QuoteImportRow = require('../../models/quoteImportRow.model');
const QuoteProduct = require('../../models/quoteProduct.model');
const { parseCsvRecords } = require('./quoteCsv.service');
const {
  findMatchingProduct,
  loadImportCatalogContext,
  normalizeImportRow,
  validateImportCatalogRules,
  validateImportRow,
} = require('./quoteImportValidation');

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
  const productSelect =
    mode === 'update_existing'
      ? '_id slug status images categoryIds templateId specifications variants._id variants.sku'
      : '_id slug status images variants._id variants.sku';
  const matchedProducts =
    lookupOr.length > 0 ? await QuoteProduct.find({ $or: lookupOr }).select(productSelect).lean() : [];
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

  const needsCatalogValidation = normalizedRows.some((norm) => {
    const match = findMatchingProduct(norm, byId, bySlug, bySku);
    const targetStatus = norm.status || match?.product?.status || CONTENT_STATUS.DRAFT;
    return targetStatus === CONTENT_STATUS.PUBLISHED || typeof norm.specifications === 'object';
  });
  const catalogCtx = needsCatalogValidation ? await loadImportCatalogContext() : null;

  let validRows = 0;
  let invalidRows = 0;
  const rowDocs = [];
  for (let idx = 0; idx < normalizedRows.length; idx += 1) {
    const norm = normalizedRows[idx];
    const rowNumber = idx + 1;
    const match = findMatchingProduct(norm, byId, bySlug, bySku);
    const errors = validateImportRow(rowNumber, norm, mode, match, actor);
    const targetStatus = norm.status || match?.product?.status || CONTENT_STATUS.DRAFT;
    if (catalogCtx && (targetStatus === CONTENT_STATUS.PUBLISHED || typeof norm.specifications === 'object')) {
      const { errors: catErrors, cleanedSpecifications } = await validateImportCatalogRules({
        rowNumber, norm, mode, match, targetStatus, catalogCtx,
      });
      errors.push(...catErrors);
      if (cleanedSpecifications !== undefined && norm.specifications !== undefined) {
        norm.specifications = cleanedSpecifications;
      }
    }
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
  }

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

const toRowDto = (doc) =>
  quoteImportRowDtoSchema.parse({
    id: String(doc._id),
    batchId: String(doc.batchId),
    rowNumber: doc.rowNumber,
    status: doc.status,
    rawData: doc.rawData,
    errors: doc.errors ?? null,
  });

module.exports = { previewProductImport, toBatchDto, toRowDto };
