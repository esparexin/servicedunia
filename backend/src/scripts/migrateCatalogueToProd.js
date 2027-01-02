require('dotenv').config({ path: require('node:path').resolve(__dirname, '../../.env') });
const fs = require('node:fs');
const path = require('node:path');
const { bindModelsToConnection, createScopedConnection, parseDbIdentity } = require('../config/db');
const DeviceBrand = require('../models/deviceBrand.model');
const QuoteCategory = require('../models/quoteCategory.model');
const QuoteFormTemplate = require('../models/quoteFormTemplate.model');
const QuoteMasterAttribute = require('../models/quoteMasterAttribute.model');
const QuoteMasterModel = require('../models/quoteMasterModel.model');
const QuoteMasterUnit = require('../models/quoteMasterUnit.model');
const QuoteProduct = require('../models/quoteProduct.model');
const { buildMigrationPlan } = require('./catalogueMigrationPlanner');
const { executeMigrationPlan, rollbackMigrationManifest } = require('./catalogueMigrationExecutor');
const { MIGRATION_COLLECTIONS } = require('./catalogueMigrationValidation');

const CATALOGUE_MODELS = [
  QuoteMasterUnit,
  QuoteMasterAttribute,
  DeviceBrand,
  QuoteCategory,
  QuoteFormTemplate,
  QuoteMasterModel,
  QuoteProduct,
];

function getArg(args, prefix) {
  const hit = args.find((a) => a.startsWith(`${prefix}=`));
  return hit ? hit.slice(prefix.length + 1).trim() : '';
}

function parseSlugListArg(raw) {
  return raw ? raw.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean) : [];
}

function parseCollectionsArg(raw) {
  if (!raw) return MIGRATION_COLLECTIONS;
  const list = raw.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  const invalid = list.filter((c) => !MIGRATION_COLLECTIONS.includes(c));
  if (invalid.length > 0) throw new Error(`Unsupported collection(s): ${invalid.join(', ')}`);
  return list;
}

function assertDistinctDatabases(sourceIdentity, targetIdentity) {
  if (sourceIdentity.hosts === targetIdentity.hosts && sourceIdentity.dbName === targetIdentity.dbName) {
    throw new Error(`Refusing migration: source and target resolve to identical DB (${targetIdentity.hosts}/${targetIdentity.dbName})`);
  }
}

async function loadCatalogueSnapshot(models, { includeDeletedProducts = false } = {}) {
  const prodQuery = includeDeletedProducts ? {} : { isDeleted: { $ne: true } };
  const [units, attributes, brands, categories, templates, modelsList, products] = await Promise.all([
    models.QuoteMasterUnit.find({}).lean(),
    models.QuoteMasterAttribute.find({}).lean(),
    models.DeviceBrand.find({}).lean(),
    models.QuoteCategory.find({}).lean(),
    models.QuoteFormTemplate.find({}).lean(),
    models.QuoteMasterModel.find({}).lean(),
    models.QuoteProduct.find(prodQuery).lean(),
  ]);
  return { units, attributes, brands, categories, templates, models: modelsList, products };
}

async function runCatalogueMigration({
  sourceUri,
  sourceDb,
  targetUri,
  targetDb,
  targetSnapshotPath,
  collections = MIGRATION_COLLECTIONS,
  excludeCategorySlugs = [],
  excludeProductSlugs = [],
  holdDraftSlugs = [],
  apply = false,
  confirmApply = false,
  backupConfirmed = false,
  manifestOut,
} = {}) {
  if (apply && (!confirmApply || !backupConfirmed)) {
    throw new Error('Production writes require --apply, --confirm-apply, and --backup-confirmed');
  }
  const sourceIdentity = parseDbIdentity(sourceUri, sourceDb);
  const targetIdentity = targetSnapshotPath
    ? { hosts: `snapshot:${path.basename(targetSnapshotPath)}`, dbName: targetDb || 'snapshot' }
    : parseDbIdentity(targetUri, targetDb);
  if (!targetSnapshotPath) assertDistinctDatabases(sourceIdentity, targetIdentity);

  const { conn: sourceConn } = await createScopedConnection({ uri: sourceUri, dbName: sourceIdentity.dbName });
  let targetConn = null;
  try {
    const sourceModels = bindModelsToConnection(sourceConn, CATALOGUE_MODELS);
    const sourceData = await loadCatalogueSnapshot(sourceModels);
    let targetData;
    let targetModels = null;
    if (targetSnapshotPath) {
      targetData = JSON.parse(fs.readFileSync(path.resolve(targetSnapshotPath), 'utf8'));
    } else {
      ({ conn: targetConn } = await createScopedConnection({ uri: targetUri, dbName: targetIdentity.dbName }));
      targetModels = bindModelsToConnection(targetConn, CATALOGUE_MODELS);
      targetData = await loadCatalogueSnapshot(targetModels, { includeDeletedProducts: true });
    }

    const plan = buildMigrationPlan({
      sourceData,
      targetData,
      collections,
      excludeCategorySlugs,
      excludeProductSlugs,
      holdDraftSlugs,
    });
    if (!apply) {
      return { mode: 'dry-run', sourceIdentity, targetIdentity, ...plan };
    }
    const { manifest, savedManifestPath } = await executeMigrationPlan({
      plan,
      targetModels,
      sourceIdentity,
      targetIdentity,
      manifestPath: manifestOut || path.resolve(process.cwd(), `migration-manifest-${Date.now()}.json`),
    });
    return { mode: 'applied', sourceIdentity, targetIdentity, savedManifestPath, manifest, ...plan };
  } finally {
    await Promise.allSettled([sourceConn.close(), targetConn ? targetConn.close() : Promise.resolve()]);
  }
}

async function runCli(argv = process.argv.slice(2)) {
  const apply = argv.includes('--apply');
  const confirmApply = argv.includes('--confirm-apply');
  const backupConfirmed = argv.includes('--backup-confirmed');
  const rollback = argv.includes('--rollback');
  const confirmRollback = argv.includes('--confirm-rollback');

  if (rollback) {
    if (!confirmRollback) throw new Error('Rollback requires --confirm-rollback');
    const manifestPath = getArg(argv, '--manifest');
    const targetUri = getArg(argv, '--target-uri') || process.env.TARGET_MONGODB_URI;
    const targetDb = getArg(argv, '--target-db') || process.env.TARGET_MONGODB_DB_NAME;
    if (!manifestPath || !targetUri) throw new Error('--manifest and --target-uri (or TARGET_MONGODB_URI) are required');
    const manifest = JSON.parse(fs.readFileSync(path.resolve(manifestPath), 'utf8'));
    const { conn, identity } = await createScopedConnection({ uri: targetUri, dbName: targetDb || manifest.targetIdentity?.dbName });
    try {
      const targetModels = bindModelsToConnection(conn, CATALOGUE_MODELS);
      const report = await rollbackMigrationManifest({ manifest, targetModels });
      return { mode: 'rollback', targetIdentity: identity, report };
    } finally {
      await conn.close();
    }
  }

  return runCatalogueMigration({
    sourceUri: getArg(argv, '--source-uri') || process.env.SOURCE_MONGODB_URI || process.env.MONGODB_URI,
    sourceDb: getArg(argv, '--source-db') || process.env.SOURCE_MONGODB_DB_NAME || process.env.MONGODB_DB_NAME,
    targetUri: getArg(argv, '--target-uri') || process.env.TARGET_MONGODB_URI,
    targetDb: getArg(argv, '--target-db') || process.env.TARGET_MONGODB_DB_NAME,
    targetSnapshotPath: getArg(argv, '--target-snapshot'),
    collections: parseCollectionsArg(getArg(argv, '--collections')),
    excludeCategorySlugs: parseSlugListArg(getArg(argv, '--exclude-categories')),
    excludeProductSlugs: parseSlugListArg(getArg(argv, '--exclude-products')),
    holdDraftSlugs: parseSlugListArg(getArg(argv, '--hold-draft')),
    apply,
    confirmApply,
    backupConfirmed,
    manifestOut: getArg(argv, '--manifest-out'),
  });
}

if (require.main === module) {
  runCli()
    .then((res) => {
      console.log(JSON.stringify(res, null, 2));
      process.exit(0);
    })
    .catch((err) => {
      console.error('Catalogue migration error:', err.message);
      process.exit(1);
    });
}

module.exports = {
  CATALOGUE_MODELS,
  assertDistinctDatabases,
  loadCatalogueSnapshot,
  runCatalogueMigration,
};
