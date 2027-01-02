const {
  quoteImportBatchDetailResponseSchema,
  quoteImportBatchListResponseSchema,
  quoteImportConfirmResponseSchema,
  quoteSlugify,
  resolveCanonicalQuoteBrand,
} = require('@servicedunia/contracts');
const { AUDIT_ACTION_TYPES, CONTENT_STATUS, DEVICE_TYPES, PUBLICATION_ENTITY_TYPES } = require('../../constants');
const { runInTransaction } = require('../../config/db');
const DeviceBrand = require('../../models/deviceBrand.model');
const QuoteCategory = require('../../models/quoteCategory.model');
const QuoteImportBatch = require('../../models/quoteImportBatch.model');
const QuoteImportRow = require('../../models/quoteImportRow.model');
const QuoteProduct = require('../../models/quoteProduct.model');
const { assertCanTransitionStatus, assertCanUpdateContent } = require('../publication.guard');
const mediaLifecycle = require('../mediaLifecycle.service');
const { recordPublicationAudit } = require('../publication.service');
const { triggerFrontendRevalidation } = require('../revalidation.service');
const { escapeRegex } = require('../../utils/pagination');
const { stringifyCsv } = require('./quoteCsv.service');
const { toBatchDto, toRowDto } = require('./quoteImportPreview.service');
const { assertHasPublishedCategory, getPublishedCategoryContext } = require('./quoteCatalogueFilters');
const { auditQuoteAction, pickDefinedOptional, unsetNullishFields } = require('./quoteDtoHelpers');
const { assertPublishedImagesCount, validateAndCleanSpecs } = require('./quoteProductAdmin.service');

const createDoc = async (Model, doc, session) =>
  session ? (await Model.create([doc], { session }))[0] : await Model.create(doc);

async function resolveBrandId(brandName, status, session = null) {
  if (!brandName) return undefined;
  const resolved = resolveCanonicalQuoteBrand(brandName);
  const slug =
    resolved.status === 'canonical' || resolved.status === 'alias'
      ? resolved.brand.slug
      : quoteSlugify(brandName);
  const name =
    resolved.status === 'canonical' || resolved.status === 'alias' ? resolved.brand.name : brandName.trim();
  if (!slug) return undefined;
  let brand = await DeviceBrand.findOne({
    $or: [{ slug }, { aliases: slug }, { name: { $regex: `^${escapeRegex(name)}$`, $options: 'i' } }],
    isDeleted: { $ne: true },
  })
    .session(session)
    .select('_id')
    .lean();
  if (!brand) {
    if (status === CONTENT_STATUS.PUBLISHED) {
      throw Object.assign(new Error(`Brand "${brandName}" does not exist for PUBLISHED product`), { status: 400 });
    }
    brand = await createDoc(
      DeviceBrand,
      { name, slug, deviceTypes: [DEVICE_TYPES.CCTV], deskEnabled: false, publicStatus: CONTENT_STATUS.DRAFT },
      session,
    );
  }
  return brand._id;
}

async function resolveCategoryId(categoryName, status, session = null) {
  if (!categoryName) {
    if (status === CONTENT_STATUS.PUBLISHED) {
      throw Object.assign(new Error('Published products require a PUBLISHED category'), { status: 400 });
    }
    return undefined;
  }
  const slug = quoteSlugify(categoryName);
  let cat = await QuoteCategory.findOne({
    $or: [{ slug }, { name: { $regex: `^${escapeRegex(categoryName.trim())}$`, $options: 'i' } }],
  })
    .session(session)
    .select('_id status')
    .lean();
  if (status === CONTENT_STATUS.PUBLISHED) {
    const { categoryMap } = await getPublishedCategoryContext();
    if (!cat || !categoryMap.has(String(cat._id))) {
      throw Object.assign(
        new Error(`Category "${categoryName}" and its parent categories must exist and be PUBLISHED`),
        { status: 400 },
      );
    }
    return cat._id;
  }
  if (!cat && slug) {
    cat = await createDoc(QuoteCategory, { name: categoryName.trim(), slug, status: CONTENT_STATUS.DRAFT }, session);
  }
  return cat?._id;
}

async function applyCreateRow(row, actor, session = null) {
  const data = row.rawData || {};
  const status = data.status === CONTENT_STATUS.PUBLISHED ? assertCanTransitionStatus(CONTENT_STATUS.PUBLISHED, actor) : CONTENT_STATUS.DRAFT;
  const images = (data.imageUrls || []).map((url, idx) => ({ url, sortOrder: idx, isPrimary: idx === 0 }));
  assertPublishedImagesCount(status, images);
  const [brandId, categoryId] = await Promise.all([
    resolveBrandId(data.brandName, status, session),
    resolveCategoryId(data.categoryName, status, session),
  ]);
  const categoryIds = categoryId ? [categoryId] : [];
  const cleanedSpecs = await validateAndCleanSpecs(categoryIds, null, data.specifications || {}, status);
  const created = await createDoc(
    QuoteProduct,
    {
      ...(brandId ? { brandId } : {}),
      categoryIds,
      name: data.name,
      slug: data.slug || quoteSlugify(data.name),
      productRole: data.productRole,
      ...pickDefinedOptional(data, ['model', 'mpn', 'barcode', 'gtin', 'description']),
      specifications: cleanedSpecs,
      status,
      slugLocked: status !== CONTENT_STATUS.DRAFT,
      mrpPaise: data.mrpPaise ?? 0,
      offerPricePaise: data.sellingPricePaise ?? 0,
      variants: data.sku
        ? [{ sku: data.sku, ...(data.model ? { model: data.model } : {}), mrpPaise: data.mrpPaise, offerPricePaise: data.sellingPricePaise }]
        : [],
      images,
    },
    session,
  );
  await recordPublicationAudit({
    entityType: PUBLICATION_ENTITY_TYPES.QUOTE_PRODUCT,
    entityId: created._id,
    entitySlug: created.slug,
    entityTitle: created.name,
    previousStatus: CONTENT_STATUS.DRAFT,
    nextStatus: status,
    actor,
    session,
  });
  return { productId: created._id, revalSlug: status === CONTENT_STATUS.PUBLISHED ? created.slug : null };
}

async function applyUpdateRow(row, actor, session = null) {
  const data = row.rawData || {};
  const product = await QuoteProduct.findById(row.productId).session(session);
  if (!product) throw new Error('Product missing during commit');
  assertCanUpdateContent(product, data, actor);
  const wasPublished = product.status === CONTENT_STATUS.PUBLISHED;
  if (data.status && data.status !== product.status) {
    assertCanTransitionStatus(data.status, actor);
    product.status = data.status;
    if (data.status !== CONTENT_STATUS.DRAFT) product.slugLocked = true;
  }
  const targetVariant = data._variantId ? product.variants.id(data._variantId) : null;
  if (targetVariant) {
    if (data.mrpPaise !== undefined) targetVariant.mrpPaise = data.mrpPaise;
    if (data.sellingPricePaise !== undefined) targetVariant.offerPricePaise = data.sellingPricePaise;
  } else {
    const patch = { ...data };
    unsetNullishFields(product, patch, ['model', 'mpn', 'barcode', 'gtin', 'description']);
    for (const key of ['name', 'description', 'model', 'mpn', 'barcode', 'gtin', 'productRole']) {
      if (patch[key] !== undefined) product[key] = patch[key];
    }
    if (data.brandName) product.brandId = await resolveBrandId(data.brandName, product.status, session);
    if (data.categoryName) {
      const catId = await resolveCategoryId(data.categoryName, product.status, session);
      if (catId) product.categoryIds = [catId, ...(product.categoryIds || []).filter((id) => String(id) !== String(catId))];
    } else if (product.status === CONTENT_STATUS.PUBLISHED) {
      await assertHasPublishedCategory(product.categoryIds);
    }
    if (data.imageUrls) product.images = data.imageUrls.map((url, idx) => ({ url, sortOrder: idx, isPrimary: idx === 0 }));
    assertPublishedImagesCount(product.status, product.images || []);
    if (data.specifications !== undefined || data.categoryName || product.status === CONTENT_STATUS.PUBLISHED) {
      product.specifications = await validateAndCleanSpecs(
        product.categoryIds, product.templateId, data.specifications ?? product.specifications, product.status,
      );
    }
    if (data.mrpPaise !== undefined) product.mrpPaise = data.mrpPaise;
    if (data.sellingPricePaise !== undefined) product.offerPricePaise = data.sellingPricePaise;
  }
  await product.save(session ? { session } : undefined);
  return { productId: product._id, revalSlug: wasPublished || product.status === CONTENT_STATUS.PUBLISHED ? product.slug : null };
}

async function confirmProductImport(batchId, actor) {
  const batch = await QuoteImportBatch.findById(batchId);
  if (!batch) return null;
  if (batch.status === 'completed') {
    return quoteImportConfirmResponseSchema.parse({ batchId: String(batch._id), appliedRows: batch.appliedRows, skippedRows: batch.invalidRows, status: batch.status });
  }
  const validRows = await QuoteImportRow.find({ batchId: batch._id, status: 'valid' }).sort({ rowNumber: 1 });
  let appliedRows = 0;
  const revalSlugs = new Set();
  for (const row of validRows) {
    try {
      let rowSlug = null;
      await runInTransaction(async (session) => {
        const res = batch.mode === 'create_only' ? await applyCreateRow(row, actor, session) : await applyUpdateRow(row, actor, session);
        row.productId = res.productId;
        rowSlug = res.revalSlug;
        row.status = 'applied';
        await row.save(session ? { session } : undefined);
      });
      if (rowSlug) revalSlugs.add(rowSlug);
      if (row.rawData?.imageUrls?.length) await mediaLifecycle.markMediaSaved(row.rawData.imageUrls);
      appliedRows += 1;
    } catch (err) {
      row.status = 'invalid';
      row.errors = [{ rowNumber: row.rowNumber, field: 'commit', reason: err.message }];
      await row.save();
    }
  }
  batch.status = 'completed';
  batch.appliedRows = appliedRows;
  await batch.save();
  await auditQuoteAction(actor, AUDIT_ACTION_TYPES.QUOTE_IMPORT_CONFIRM, 'QuoteImportBatch', String(batch._id), `Confirmed CSV import (${batch.mode}: ${appliedRows}/${batch.totalRows} rows)`, { mode: batch.mode, appliedRows, totalRows: batch.totalRows }, true);
  if (revalSlugs.size > 0) {
    const slugPaths = Array.from(revalSlugs).slice(0, 50).map((slug) => `/quote/${slug}`);
    triggerFrontendRevalidation(['/quote', '/sitemap.xml', ...slugPaths]);
  }
  return quoteImportConfirmResponseSchema.parse({
    batchId: String(batch._id),
    appliedRows,
    skippedRows: batch.totalRows - appliedRows,
    status: batch.status,
  });
}

async function listImportBatches(query = {}) {
  const limit = Math.min(Number(query.limit) || 20, 100);
  const offset = Math.max(Number(query.offset) || 0, 0);
  const [rows, total] = await Promise.all([
    QuoteImportBatch.find().sort({ createdAt: -1 }).skip(offset).limit(limit).lean(),
    QuoteImportBatch.countDocuments(),
  ]);
  return quoteImportBatchListResponseSchema.parse({ items: rows.map(toBatchDto), total });
}

async function getImportBatchDetail(batchId) {
  const batch = await QuoteImportBatch.findById(batchId).lean();
  if (!batch) return null;
  const rows = await QuoteImportRow.find({ batchId: batch._id }).sort({ rowNumber: 1 }).lean();
  return quoteImportBatchDetailResponseSchema.parse({
    ...toBatchDto(batch),
    errors: rows.flatMap((r) => r.errors || []),
    rows: rows.map(toRowDto),
  });
}

async function exportBatchErrorsCsv(batchId) {
  const rows = await QuoteImportRow.find({ batchId, status: 'invalid' }).sort({ rowNumber: 1 }).lean();
  return stringifyCsv(
    ['row_number', 'field', 'reason'],
    rows.flatMap((r) => (r.errors || []).map((e) => ({ row_number: r.rowNumber, field: e.field, reason: e.reason }))),
  );
}

module.exports = { confirmProductImport, exportBatchErrorsCsv, getImportBatchDetail, listImportBatches };
