require('dotenv').config({ path: require('node:path').resolve(__dirname, '../../.env') });
const fs = require('node:fs');
const path = require('node:path');
const mongoose = require('mongoose');
const { connectDB, disconnectDB } = require('../config/db');

function loadAllModels() {
  const modelsDir = path.resolve(__dirname, '../models');
  for (const file of fs.readdirSync(modelsDir)) {
    if (file.endsWith('.model.js')) {
      require(path.join(modelsDir, file));
    }
  }
}

/**
 * Controlled index audit and synchronization script.
 * Defaults to read-only diffIndexes(); passes `--apply` to run Model.syncIndexes() safely.
 */
async function syncDatabaseIndexes({
  apply = false,
  confirmApply = false,
  connect = connectDB,
  disconnect = disconnectDB,
} = {}) {
  if (apply && !confirmApply) {
    throw new Error('Refusing index mutation without explicit --confirm-apply flag');
  }
  loadAllModels();
  await connect();
  try {
    const models = Object.values(mongoose.models);
    const report = [];
    for (const Model of models) {
      const diff = await Model.diffIndexes();
      let dropped = [];
      if (apply && (diff.toDrop.length > 0 || diff.toCreate.length > 0)) {
        dropped = await Model.syncIndexes();
      }
      report.push({
        model: Model.modelName,
        collection: Model.collection.collectionName,
        toCreate: diff.toCreate,
        toDrop: diff.toDrop,
        appliedDrops: dropped,
      });
    }
    return { dryRun: !apply, models: report };
  } finally {
    await disconnect();
  }
}

if (require.main === module) {
  const apply = process.argv.includes('--apply');
  const confirmApply = process.argv.includes('--confirm-apply');
  syncDatabaseIndexes({ apply, confirmApply })
    .then((result) => {
      console.log(JSON.stringify(result, null, 2));
      process.exit(0);
    })
    .catch((err) => {
      console.error('Database index sync failed:', err.message);
      process.exit(1);
    });
}

module.exports = { loadAllModels, syncDatabaseIndexes };
