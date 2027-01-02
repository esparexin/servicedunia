require('dotenv').config({ path: require('node:path').resolve(__dirname, '../../.env') });
const { DEFAULT_BRAND_PROFILES, DEFAULT_SERVICE_TECHNICAL_GUIDES } = require('@servicedunia/contracts');
const { connectDB, disconnectDB } = require('../config/db');
const DeviceBrand = require('../models/deviceBrand.model');
const Service = require('../models/service.model');

/**
 * Non-destructive, idempotent backfill for existing live records.
 * Populates ONLY missing repairProfile / technicalGuide fields and never modifies
 * owner-edited values, publication status, or slugLocked flags.
 */
async function migrateKnowledgeMetadata({
  apply = false,
  confirmApply = false,
  models = { DeviceBrand, Service },
  connect = connectDB,
  disconnect = disconnectDB,
} = {}) {
  if (apply && !confirmApply) {
    throw new Error('Refusing knowledge metadata write without --confirm-apply');
  }
  const dryRun = !apply;
  const summary = {
    dryRun,
    brandsScanned: 0,
    brandsUpdated: 0,
    brandsSkippedOwnerEdited: 0,
    servicesScanned: 0,
    servicesUpdated: 0,
    servicesSkippedOwnerEdited: 0,
  };

  await connect();
  try {
    const brands = await models.DeviceBrand.find({});
    for (const brand of brands) {
      summary.brandsScanned += 1;
      const profile = DEFAULT_BRAND_PROFILES[brand.slug];
      const hasExisting =
        Boolean(brand.repairProfile?.modelGuidance?.trim()) ||
        (Array.isArray(brand.repairProfile?.commonIssues) && brand.repairProfile.commonIssues.length > 0);
      if (hasExisting || !profile) {
        summary.brandsSkippedOwnerEdited += 1;
        continue;
      }
      summary.brandsUpdated += 1;
      if (!dryRun) {
        brand.repairProfile = profile;
        await brand.save();
      }
    }

    const services = await models.Service.find({});
    for (const svc of services) {
      summary.servicesScanned += 1;
      const guide = DEFAULT_SERVICE_TECHNICAL_GUIDES[svc.slug];
      const tg = svc.technicalGuide;
      const hasExisting =
        Boolean(tg?.repairVsReplace?.trim() || tg?.costAndWarranty?.trim()) ||
        Boolean(tg?.possibleCauses?.length || tg?.diagnosisOptions?.length || tg?.limitations?.length);
      if (hasExisting || !guide) {
        summary.servicesSkippedOwnerEdited += 1;
        continue;
      }
      summary.servicesUpdated += 1;
      if (!dryRun) {
        svc.technicalGuide = guide;
        await svc.save();
      }
    }

    return summary;
  } finally {
    await disconnect();
  }
}

if (require.main === module) {
  const apply = process.argv.includes('--apply');
  const confirmApply = process.argv.includes('--confirm-apply');
  migrateKnowledgeMetadata({ apply, confirmApply })
    .then((result) => {
      console.log('Knowledge metadata migration summary:', JSON.stringify(result));
      process.exit(0);
    })
    .catch((err) => {
      console.error('Knowledge metadata migration failed:', err.message);
      process.exit(1);
    });
}

module.exports = { migrateKnowledgeMetadata };
