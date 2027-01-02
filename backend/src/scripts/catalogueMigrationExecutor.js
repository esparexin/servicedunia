const fs = require('node:fs');
const path = require('node:path');
const { CONTENT_STATUS } = require('@servicedunia/contracts');
const { triggerFrontendRevalidation } = require('../services/revalidation.service');
const { MIGRATION_COLLECTIONS } = require('./catalogueMigrationValidation');

const COLLECTION_MODEL_MAP = {
  units: 'QuoteMasterUnit',
  attributes: 'QuoteMasterAttribute',
  brands: 'DeviceBrand',
  categories: 'QuoteCategory',
  templates: 'QuoteFormTemplate',
  models: 'QuoteMasterModel',
  products: 'QuoteProduct',
};

function writeManifestSafe(manifestPath, manifest) {
  if (!manifestPath) return null;
  const resolved = path.resolve(manifestPath);
  fs.mkdirSync(path.dirname(resolved), { recursive: true });
  fs.writeFileSync(resolved, JSON.stringify(manifest, null, 2), 'utf8');
  return resolved;
}

function collectRevalidatePaths(plan) {
  const paths = new Set(['/quote', '/sitemap.xml']);
  for (const op of plan.operations.categories || []) {
    if (op.doc?.status === CONTENT_STATUS.PUBLISHED) paths.add(`/quote/category/${op.slug}`);
  }
  for (const op of plan.operations.products || []) {
    if (op.doc?.status === CONTENT_STATUS.PUBLISHED) paths.add(`/quote/${op.slug}`);
  }
  return Array.from(paths);
}

/**
 * Applies a previously validated dry-run plan idempotently and records every created ID
 * and pre-update snapshot so targeted rollback can reverse any partial or full execution.
 */
async function executeMigrationPlan({
  plan,
  targetModels,
  sourceIdentity,
  targetIdentity,
  manifestPath,
  revalidate = triggerFrontendRevalidation,
}) {
  const manifest = {
    version: 1,
    executedAt: new Date().toISOString(),
    sourceIdentity,
    targetIdentity,
    summaryTable: plan.summaryTable,
    createdIds: Object.fromEntries(MIGRATION_COLLECTIONS.map((c) => [c, []])),
    updatedSnapshots: [],
    appliedCounts: { created: 0, updated: 0 },
    status: 'in_progress',
    error: null,
  };

  try {
    for (const col of plan.selectedCollections) {
      const Model = targetModels[COLLECTION_MODEL_MAP[col]];
      const ops = plan.operations[col] || [];
      for (const op of ops) {
        if (op.action === 'create') {
          const created = await Model.create(op.doc);
          manifest.createdIds[col].push(String(created._id));
          manifest.appliedCounts.created += 1;
        } else if (op.action === 'update') {
          manifest.updatedSnapshots.push({ collection: col, id: String(op.id), slug: op.slug, before: op.before });
          await Model.updateOne({ _id: op.id }, { $set: op.patch });
          manifest.appliedCounts.updated += 1;
        }
      }
    }
    manifest.status = 'completed';
  } catch (err) {
    manifest.status = 'failed_partial';
    manifest.error = err.message;
    writeManifestSafe(manifestPath, manifest);
    throw Object.assign(new Error(`Migration aborted safely (${manifestPath || 'in-memory'}): ${err.message}`), { manifest });
  }

  const savedManifestPath = writeManifestSafe(manifestPath, manifest);
  if (manifest.appliedCounts.created > 0 || manifest.appliedCounts.updated > 0) {
    revalidate(collectRevalidatePaths(plan));
  }
  return { manifest, savedManifestPath };
}

/**
 * Targeted rollback using only recorded createdIds and before-snapshots from a migration manifest.
 * Never performs broad collection drops or overwrites unrelated production documents.
 */
async function rollbackMigrationManifest({ manifest, targetModels, revalidate = triggerFrontendRevalidation }) {
  if (!manifest || !manifest.createdIds) {
    throw new Error('Invalid migration rollback manifest');
  }
  const reversed = [...MIGRATION_COLLECTIONS].reverse();
  const report = { deletedByCollection: {}, restoredUpdates: 0 };

  for (const col of reversed) {
    const ids = manifest.createdIds[col] || [];
    if (ids.length === 0) continue;
    const Model = targetModels[COLLECTION_MODEL_MAP[col]];
    const res = await Model.deleteMany({ _id: { $in: ids } });
    report.deletedByCollection[col] = res.deletedCount ?? ids.length;
  }

  for (const snap of [...(manifest.updatedSnapshots || [])].reverse()) {
    const Model = targetModels[COLLECTION_MODEL_MAP[snap.collection]];
    if (!Model) continue;
    await Model.updateOne({ _id: snap.id }, { $set: snap.before });
    report.restoredUpdates += 1;
  }

  revalidate(['/quote', '/sitemap.xml']);
  return report;
}

module.exports = {
  COLLECTION_MODEL_MAP,
  executeMigrationPlan,
  rollbackMigrationManifest,
};
