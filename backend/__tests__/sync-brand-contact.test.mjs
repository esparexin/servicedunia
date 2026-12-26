import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { BUSINESS_SETTINGS } = require('@servicedunia/contracts');
const { buildSettingsSyncPlan } = require('../src/scripts/syncBrandContactSettings.js');

test('buildSettingsSyncPlan migrates legacy phone/address/maps URLs while preserving custom settings', () => {
  const plan = buildSettingsSyncPlan({
    phoneDisplay: '+91 90307 87819',
    whatsappNumber: '919030787819',
    streetAddress: 'Main Road',
    city: 'Macherla',
    district: 'Palnadu',
    state: 'Andhra Pradesh',
    stateCode: 'AP',
    postalCode: '522426',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=16.470440762015613,79.43290008632346',
    googleMapsEmbedUrl: 'https://maps.google.com/maps?q=16.470440762015613,79.43290008632346&z=16&output=embed',
    headerLogo: 'https://res.cloudinary.com/demo/custom-logo.png',
  });

  assert.equal(plan.hasChanges, true);
  assert.deepEqual(plan.patch, {
    phoneDisplay: '+91 79015 46167',
    whatsappNumber: '917901546167',
    streetAddress: 'Main Road, ICICI Bank Building, NMR Plaza',
    googleMapsUrl: BUSINESS_SETTINGS.googleMapsUrl,
    googleMapsEmbedUrl: BUSINESS_SETTINGS.googleMapsEmbedUrl,
    googleBusinessProfileUrl: BUSINESS_SETTINGS.googleBusinessProfileUrl,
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
    googleMapsUrl: BUSINESS_SETTINGS.googleMapsUrl,
    googleMapsEmbedUrl: BUSINESS_SETTINGS.googleMapsEmbedUrl,
    googleBusinessProfileUrl: BUSINESS_SETTINGS.googleBusinessProfileUrl,
  });
  assert.equal(clean.hasChanges, false);
  assert.deepEqual(clean.patch, {});

  const customPreserved = buildSettingsSyncPlan({
    phoneDisplay: '+91 79015 46167',
    whatsappNumber: '917901546167',
    streetAddress: 'Main Road, ICICI Bank Building, NMR Plaza',
    city: 'Macherla',
    district: 'Palnadu',
    state: 'Andhra Pradesh',
    stateCode: 'AP',
    postalCode: '522426',
    googleMapsUrl: 'https://www.google.com/maps/dir/?api=1&destination=ServiceDunia+Custom',
    googleMapsEmbedUrl: 'https://www.google.com/maps/embed?pb=!1m18!1m12!custom',
    googleBusinessProfileUrl: 'https://g.page/r/custom-gbp/review',
  });
  assert.equal(customPreserved.hasChanges, false);
  assert.deepEqual(customPreserved.patch, {});
});
