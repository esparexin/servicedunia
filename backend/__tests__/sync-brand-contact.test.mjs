import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { buildSettingsSyncPlan } = require('../src/scripts/syncBrandContactSettings.js');

test('buildSettingsSyncPlan replaces only legacy phone/whatsapp/address while preserving unrelated settings', () => {
  const plan = buildSettingsSyncPlan({
    phoneDisplay: '+91 90307 87819',
    whatsappNumber: '919030787819',
    streetAddress: 'Main Road',
    city: 'Macherla',
    district: 'Palnadu',
    state: 'Andhra Pradesh',
    stateCode: 'AP',
    postalCode: '522426',
    headerLogo: 'https://res.cloudinary.com/demo/custom-logo.png',
  });

  assert.equal(plan.hasChanges, true);
  assert.deepEqual(plan.patch, {
    phoneDisplay: '+91 79015 46167',
    whatsappNumber: '917901546167',
    streetAddress: 'Main Road, ICICI Bank Building, NMR Plaza',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=16.470440762015613,79.43290008632346',
    googleMapsEmbedUrl: 'https://maps.google.com/maps?q=16.470440762015613,79.43290008632346&z=16&output=embed',
  });

  const clean = buildSettingsSyncPlan({
    phoneDisplay: '+91 79015 46167',
    whatsappNumber: '917901546167',
    streetAddress: 'Main Road, ICICI Bank Building, NMR Plaza',
    city: 'Macherla',
    district: 'Palnadu',
    state: 'Andhra Pradesh',
    stateCode: 'AP',
    postalCode: '522426',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=16.470440762015613,79.43290008632346',
    googleMapsEmbedUrl: 'https://maps.google.com/maps?q=16.470440762015613,79.43290008632346&z=16&output=embed',
  });
  assert.equal(clean.hasChanges, false);
  assert.deepEqual(clean.patch, {});
});
