import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SYMPTOM_CATALOG,
  formatVerificationSources,
  parseCsvTokens,
  parseVerificationSources,
  resolveBrandRepairProfile,
  resolveServiceTechnicalGuide,
} from '../dist/esm/index.js';

test('knowledge SSOT exposes all 27 symptoms and shared verification/CSV helpers', () => {
  assert.equal(DEFAULT_SYMPTOM_CATALOG.length, 27);
  assert.deepEqual(parseCsvTokens(' Apple, apple, MACBOOK , '), ['apple', 'macbook']);
  const sources = parseVerificationSources(
    [
      'Apple Support | https://support.apple.com',
      'Invalid | ftp://bad.example.com',
      'No URL',
      'Microsoft | https://support.microsoft.com',
      'A | https://a.com',
      'B | https://b.com',
      'C | https://c.com',
      'D | https://d.com',
      'Overflow | https://overflow.com',
    ].join('\n'),
  );
  assert.equal(sources.length, 6);
  assert.equal(sources[0].label, 'Apple Support');
  assert.match(formatVerificationSources(sources.slice(0, 1)), /^Apple Support \| https:\/\/support\.apple\.com$/);
});

test('resolveBrandRepairProfile supports unmigrated, valid DB, partial DB, legacy null, and CCTV brands', () => {
  const unmigrated = resolveBrandRepairProfile({ name: 'Dell', slug: 'dell', repairProfile: undefined });
  assert.ok(unmigrated.commonIssues.length > 0 && unmigrated.modelGuidance.length > 0);

  const partialGuidance = resolveBrandRepairProfile({
    name: 'Dell',
    slug: 'dell',
    repairProfile: { commonIssues: [], modelGuidance: 'Custom Dell bench note' },
  });
  assert.equal(partialGuidance.modelGuidance, 'Custom Dell bench note');
  assert.deepEqual(partialGuidance.commonIssues, unmigrated.commonIssues);

  const legacyNull = resolveBrandRepairProfile({
    name: 'Dell',
    slug: 'dell',
    repairProfile: { commonIssues: [null, '  '], modelGuidance: '   ' },
  });
  assert.deepEqual(legacyNull, unmigrated);

  const cctv = resolveBrandRepairProfile({ name: 'Cp Plus Custom', slug: 'cp-plus-custom' }, 'Macherla', true);
  assert.ok(cctv.commonIssues.some((c) => c.includes('CCTV')));
});

test('resolveServiceTechnicalGuide prioritizes valid DB metadata, merges partial fields, and ignores legacy nulls', () => {
  const partial = resolveServiceTechnicalGuide(
    {
      slug: 'laptop-battery-charger-dc-jack-repair',
      symptomKeys: ['no_power'],
      technicalGuide: {
        possibleCauses: ['Custom DB battery fault', '  '],
        diagnosisOptions: [],
        repairVsReplace: '',
        limitations: [null, ''],
      },
    },
    'laptop-repair',
  );
  assert.deepEqual(partial.possibleCauses, ['Custom DB battery fault']);
  assert.ok(partial.diagnosisOptions.length > 0);
  assert.ok(partial.repairVsReplace.length > 0);

  const macbook = resolveServiceTechnicalGuide({ slug: 'unknown-mac-service', symptomKeys: [] }, 'macbook-repair');
  assert.ok(macbook.limitations.some((l) => l.includes('Apple Silicon')));

  const cctv = resolveServiceTechnicalGuide({ slug: 'unknown-cctv-service', symptomKeys: [] }, 'cctv-service');
  assert.ok(cctv.limitations.some((l) => l.includes('independent CCTV')));
});
