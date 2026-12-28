require('dotenv').config();
const { connectDB, disconnectDB } = require('../config/db');
const DeviceBrand = require('../models/deviceBrand.model');
const Service = require('../models/service.model');
const { DEFAULT_BRAND_PROFILES } = require('../services/defaultBrandProfilesData');
const { DEFAULT_SERVICE_TECHNICAL_GUIDES } = require('./data/serviceduniaServiceGuidesData');

/**
 * Non-destructive, idempotent backfill for existing live records.
 * Populates ONLY missing repairProfile / technicalGuide fields and never modifies
 * owner-edited values, publication status, or slugLocked flags.
 */
async function migrateKnowledgeMetadata({
  dryRun = true,
  models = { DeviceBrand, Service },
  connect = connectDB,
  disconnect = disconnectDB,
} = {}) {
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
      const hasExisting =
        Boolean(svc.technicalGuide?.repairVsReplace?.trim()) ||
        (Array.isArray(svc.technicalGuide?.possibleCauses) && svc.technicalGuide.possibleCauses.length > 0);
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
  const dryRun = !process.argv.includes('--apply');
  migrateKnowledgeMetadata({ dryRun })
    .then((result) => {
      console.log('Knowledge metadata migration summary:', JSON.stringify(result));
      process.exit(0);
    })
    .catch((err) => {
      console.error('Knowledge metadata migration failed:', err);
      process.exit(1);
    });
}

module.exports = { migrateKnowledgeMetadata };
