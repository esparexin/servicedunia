import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { migrateKnowledgeMetadata } = require('../src/scripts/migrateKnowledgeMetadata.js');

test('migrateKnowledgeMetadata backfills missing profiles only and never overwrites owner-edited records', async () => {
  const brandDocs = [
    { slug: 'dell', repairProfile: undefined, saved: 0, async save() { this.saved += 1; } },
    {
      slug: 'apple',
      repairProfile: { commonIssues: ['Owner custom issue'], modelGuidance: 'Owner custom guidance' },
      saved: 0,
      async save() { this.saved += 1; },
    },
  ];
  const serviceDocs = [
    { slug: 'laptop-battery-charger-dc-jack-repair', technicalGuide: undefined, saved: 0, async save() { this.saved += 1; } },
    {
      slug: 'laptop-screen-display-replacement-macherla',
      technicalGuide: { possibleCauses: ['Custom cause'], diagnosisOptions: [], repairVsReplace: 'Custom policy', limitations: [] },
      saved: 0,
      async save() { this.saved += 1; },
    },
  ];

  const models = {
    DeviceBrand: { find: async () => brandDocs },
    Service: { find: async () => serviceDocs },
  };

  const dry = await migrateKnowledgeMetadata({ dryRun: true, models, connect: async () => {}, disconnect: async () => {} });
  assert.equal(dry.dryRun, true);
  assert.equal(dry.brandsUpdated, 1);
  assert.equal(dry.brandsSkippedOwnerEdited, 1);
  assert.equal(dry.servicesUpdated, 1);
  assert.equal(dry.servicesSkippedOwnerEdited, 1);
  assert.equal(brandDocs[0].saved, 0);
  assert.equal(serviceDocs[0].saved, 0);

  const applied = await migrateKnowledgeMetadata({ dryRun: false, models, connect: async () => {}, disconnect: async () => {} });
  assert.equal(applied.dryRun, false);
  assert.equal(applied.brandsUpdated, 1);
  assert.equal(applied.servicesUpdated, 1);
  assert.equal(brandDocs[0].saved, 1);
  assert.equal(brandDocs[1].saved, 0);
  assert.equal(brandDocs[1].repairProfile.modelGuidance, 'Owner custom guidance');
  assert.equal(serviceDocs[0].saved, 1);
  assert.equal(serviceDocs[1].saved, 0);
  assert.equal(serviceDocs[1].technicalGuide.repairVsReplace, 'Custom policy');
});
