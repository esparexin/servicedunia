const {
  quoteImportBatchDetailResponseSchema,
  quoteImportBatchListResponseSchema,
  quoteImportConfirmResponseSchema,
} = require('@servicedunia/contracts');
const { AUDIT_ACTION_TYPES } = require('../../constants');
const { runInTransaction } = require('../../config/db');
const QuoteImportBatch = require('../../models/quoteImportBatch.model');
const QuoteImportRow = require('../../models/quoteImportRow.model');
const QuoteProduct = require('../../models/quoteProduct.model');
const mediaLifecycle = require('../mediaLifecycle.service');
const { triggerFrontendRevalidation } = require('../revalidation.service');
const { stringifyCsv } = require('./quoteCsv.service');
const { auditQuoteAction } = require('./quoteDtoHelpers');
const { applyCreateRow, applyRowRelationships, applyUpdateRow } = require('./quoteImportApply.service');
const { toBatchDto, toRowDto } = require('./quoteImportPreview.service');

async function commitRelationshipsPass(appliedWithRels) {
  if (appliedWithRels.length === 0) return;
  const targetSlugs = Array.from(
    new Set(appliedWithRels.flatMap(({ row }) => (row.rawData?.relationships || []).map((r) => r.targetSlug))),
  );
  if (targetSlugs.length === 0) return;
  const targets = await QuoteProduct.find({ slug: { $in: targetSlugs } }).select('_id slug').lean();
  const slugToId = new Map(targets.map((t) => [t.slug, t._id]));
  for (const { productId, row } of appliedWithRels) {
    await runInTransaction((session) => applyRowRelationships(productId, row.rawData.relationships, slugToId, session));
  }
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
  const appliedWithRels = [];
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
      if (Array.isArray(row.rawData?.relationships) && row.rawData.relationships.length > 0) {
        appliedWithRels.push({ productId: row.productId, row });
      }
      if (row.rawData?.imageUrls?.length) await mediaLifecycle.markMediaSaved(row.rawData.imageUrls);
      appliedRows += 1;
    } catch (err) {
      row.status = 'invalid';
      row.errors = [{ rowNumber: row.rowNumber, field: 'commit', reason: err.message }];
      await row.save();
    }
  }
  await commitRelationshipsPass(appliedWithRels);
  batch.status = 'completed';
  batch.appliedRows = appliedRows;
  await batch.save();
  await auditQuoteAction(
    actor,
    AUDIT_ACTION_TYPES.QUOTE_IMPORT_CONFIRM,
    'QuoteImportBatch',
    String(batch._id),
    `Confirmed CSV import (${batch.mode}: ${appliedRows}/${batch.totalRows} rows)`,
    { mode: batch.mode, appliedRows, totalRows: batch.totalRows },
    true,
  );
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
