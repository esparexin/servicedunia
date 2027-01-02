import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { migrateKnowledgeMetadata } = require('../src/scripts/migrateKnowledgeMetadata.js');

test('migrateKnowledgeMetadata requires --confirm-apply, defaults to dryRun, and never overwrites owner-edited records', async () => {
  await assert.rejects(
    () => migrateKnowledgeMetadata({ apply: true, confirmApply: false, connect: async () => {}, disconnect: async () => {} }),
    /--confirm-apply/,
  );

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
    {
      slug: 'laptop-ram-ssd-storage-upgrade-macherla',
      technicalGuide: { possibleCauses: [], diagnosisOptions: ['Custom diagnosis only'], repairVsReplace: '', limitations: [] },
      saved: 0,
      async save() { this.saved += 1; },
    },
  ];

  const models = {
    DeviceBrand: { find: async () => brandDocs },
    Service: { find: async () => serviceDocs },
  };

  const dry = await migrateKnowledgeMetadata({ models, connect: async () => {}, disconnect: async () => {} });
  assert.equal(dry.dryRun, true);
  assert.equal(dry.brandsUpdated, 1);
  assert.equal(dry.brandsSkippedOwnerEdited, 1);
  assert.equal(dry.servicesUpdated, 1);
  assert.equal(dry.servicesSkippedOwnerEdited, 2);
  assert.equal(brandDocs[0].saved, 0);
  assert.equal(serviceDocs[0].saved, 0);

  const applied = await migrateKnowledgeMetadata({ apply: true, confirmApply: true, models, connect: async () => {}, disconnect: async () => {} });
  assert.equal(applied.dryRun, false);
  assert.equal(applied.brandsUpdated, 1);
  assert.equal(applied.servicesUpdated, 1);
  assert.equal(brandDocs[0].saved, 1);
  assert.equal(brandDocs[1].saved, 0);
  assert.equal(brandDocs[1].repairProfile.modelGuidance, 'Owner custom guidance');
  assert.equal(serviceDocs[0].saved, 1);
  assert.equal(serviceDocs[1].saved, 0);
  assert.equal(serviceDocs[1].technicalGuide.repairVsReplace, 'Custom policy');
  assert.equal(serviceDocs[2].saved, 0);
  assert.deepEqual(serviceDocs[2].technicalGuide.diagnosisOptions, ['Custom diagnosis only']);
});
