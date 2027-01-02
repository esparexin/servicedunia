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

  const legacyCoordDir = buildSettingsSyncPlan({
    phoneDisplay: '+91 79015 46167',
    whatsappNumber: '917901546167',
    streetAddress: 'Main Road, ICICI Bank Building, NMR Plaza',
    city: 'Macherla',
    district: 'Palnadu',
    state: 'Andhra Pradesh',
    stateCode: 'AP',
    postalCode: '522426',
    googleMapsUrl: 'https://www.google.com/maps/dir/?api=1&destination=16.470440762015613,79.43290008632346',
    googleMapsEmbedUrl:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3826.1001431849336!2d79.43030967587501!3d16.470466128570543!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x8fac30fb3b4b2cd9%3A0xc56c5a3cd0c3ef2a!2sServiceDunia!5e0!3m2!1sen!2sin!4v1798302129656!5m2!1sen!2sin',
    googleBusinessProfileUrl: BUSINESS_SETTINGS.googleBusinessProfileUrl,
  });
  assert.equal(legacyCoordDir.hasChanges, true);
  assert.deepEqual(legacyCoordDir.patch, {
    googleMapsUrl: BUSINESS_SETTINGS.googleMapsUrl,
    googleMapsEmbedUrl: BUSINESS_SETTINGS.googleMapsEmbedUrl,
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
    googleMapsUrl:
      'https://www.google.com/maps/dir/?api=1&destination=ServiceDunia+Macherla&destination_place_id=ChIJ2SxLO_swrI8RKu_D0DxabMU',
    googleMapsEmbedUrl: BUSINESS_SETTINGS.googleMapsEmbedUrl,
    googleBusinessProfileUrl: 'https://www.google.com/maps/place/ServiceDunia/@16.470461,79.4328846,17z/data=!1s0x8fac30fb3b4b2cd9:0xc56c5a3cd0c3ef2a',
  });
  assert.equal(customPreserved.hasChanges, false);
  assert.deepEqual(customPreserved.patch, {});

  const foreignReplaced = buildSettingsSyncPlan({
    phoneDisplay: '+91 79015 46167',
    whatsappNumber: '917901546167',
    streetAddress: 'Main Road, ICICI Bank Building, NMR Plaza',
    city: 'Macherla',
    district: 'Palnadu',
    state: 'Andhra Pradesh',
    stateCode: 'AP',
    postalCode: '522426',
    googleMapsUrl: 'https://www.google.com/maps/dir/?api=1&destination=Other&destination_place_id=ChIJForeign123',
    googleMapsEmbedUrl: BUSINESS_SETTINGS.googleMapsEmbedUrl,
    googleBusinessProfileUrl: 'https://www.google.com/maps?cid=999999999',
  });
  assert.equal(foreignReplaced.hasChanges, true);
  assert.deepEqual(foreignReplaced.patch, {
    googleMapsUrl: BUSINESS_SETTINGS.googleMapsUrl,
    googleBusinessProfileUrl: BUSINESS_SETTINGS.googleBusinessProfileUrl,
  });
});

test('buildSettingsSyncPlan with reconcileMissing fills empty SSOT fields and appends DRAFT areas without overwriting published areas', () => {
  const plan = buildSettingsSyncPlan(
    {
      brandName: '',
      email: '',
      phoneDisplay: '+91 79015 46167',
      whatsappNumber: '917901546167',
      whatsappDiagnosisMessage: '',
      openingHoursLabel: '',
      streetAddress: 'Main Road, ICICI Bank Building, NMR Plaza',
      city: 'Macherla',
      district: 'Palnadu',
      state: 'Andhra Pradesh',
      stateCode: 'AP',
      postalCode: '522426',
      googleMapsUrl: BUSINESS_SETTINGS.googleMapsUrl,
      googleMapsEmbedUrl: BUSINESS_SETTINGS.googleMapsEmbedUrl,
      googleBusinessProfileUrl: BUSINESS_SETTINGS.googleBusinessProfileUrl,
      serviceAreas: [
        { name: 'Macherla', slug: 'macherla', mandal: 'Macherla', district: 'Palnadu', state: 'Andhra Pradesh', isPrimary: true, status: 'PUBLISHED', geoNote: 'Custom published note' },
      ],
    },
    { reconcileMissing: true },
  );

  assert.equal(plan.hasChanges, true);
  assert.equal(plan.patch.brandName, BUSINESS_SETTINGS.brandName);
  assert.equal(plan.patch.email, BUSINESS_SETTINGS.email);
  assert.equal(plan.patch.whatsappDiagnosisMessage, BUSINESS_SETTINGS.whatsappDiagnosisMessage);
  assert.equal(plan.patch.openingHoursLabel, BUSINESS_SETTINGS.openingHours.label);
  assert.ok(plan.addedServiceAreasCount > 0);
  const macherla = plan.patch.serviceAreas.find((a) => a.slug === 'macherla');
  assert.equal(macherla.status, 'PUBLISHED');
  assert.equal(macherla.geoNote, 'Custom published note');
  const addedDrafts = plan.patch.serviceAreas.filter((a) => a.slug !== 'macherla');
  assert.ok(addedDrafts.every((a) => a.status === 'DRAFT'));
});
