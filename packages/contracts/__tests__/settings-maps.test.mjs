import test from 'node:test';
import assert from 'node:assert/strict';
import * as contracts from '../dist/esm/index.js';

test('Google Maps and Google Business Profile validators enforce trusted hosts, paths, and lengths', () => {
  assert.equal(contracts.isTrustedGoogleMapsEmbedUrl(''), true);
  assert.equal(contracts.isTrustedGoogleMapsEmbedUrl(contracts.BUSINESS_SETTINGS.googleMapsEmbedUrl), true);
  assert.equal(
    contracts.isTrustedGoogleMapsEmbedUrl('https://maps.google.com/maps?q=16.47,79.43&output=embed'),
    true,
  );
  assert.equal(
    contracts.isTrustedGoogleMapsEmbedUrl('https://www.google.com/maps/place/ServiceDunia'),
    false,
  );
  assert.equal(
    contracts.isTrustedGoogleMapsEmbedUrl('https://maps.app.goo.gl/share-link'),
    false,
  );
  assert.equal(
    contracts.isTrustedGoogleMapsEmbedUrl('https://www.google.com.evil.example/maps/embed?pb=123'),
    false,
  );

  assert.equal(contracts.isValidGoogleMapsLink('https://www.google.com/maps?cid=14225844540203593514'), true);
  assert.equal(contracts.isValidGoogleMapsLink('https://maps.app.goo.gl/abcd'), true);
  assert.equal(contracts.isValidGoogleMapsLink('http://www.google.com/maps'), false);
  assert.equal(contracts.isValidGoogleMapsLink('javascript:alert(1)'), false);

  const valid = contracts.updateSiteSettingsSchema.safeParse({
    googleMapsUrl: contracts.BUSINESS_SETTINGS.googleMapsUrl,
    googleMapsEmbedUrl: contracts.BUSINESS_SETTINGS.googleMapsEmbedUrl,
    googleBusinessProfileUrl: contracts.BUSINESS_SETTINGS.googleBusinessProfileUrl,
  });
  assert.equal(valid.success, true);

  assert.equal(
    contracts.updateSiteSettingsSchema.safeParse({
      googleMapsEmbedUrl: 'https://maps.app.goo.gl/not-embeddable',
    }).success,
    false,
  );

  const fallback = contracts.resolveBusinessSettings({
    googleMapsUrl: 'https://evil.example/redirect',
    googleMapsEmbedUrl: 'https://evil.example/embed',
    googleBusinessProfileUrl: 'javascript:alert(1)',
  });
  assert.equal(fallback.googleMapsUrl, contracts.BUSINESS_SETTINGS.googleMapsUrl);
  assert.equal(fallback.googleMapsEmbedUrl, contracts.BUSINESS_SETTINGS.googleMapsEmbedUrl);
  assert.equal(fallback.googleBusinessProfileUrl, contracts.BUSINESS_SETTINGS.googleBusinessProfileUrl);

  const legacyFallback = contracts.resolveBusinessSettings({
    googleMapsUrl: 'https://www.google.com/maps/dir/?api=1&destination=16.470440762015613,79.43290008632346',
    googleMapsEmbedUrl: 'https://maps.google.com/maps?q=16.470440762015613,79.43290008632346&z=16&output=embed',
    googleBusinessProfileUrl: 'https://www.google.com/maps?cid=14225844540203593514',
  });
  assert.equal(legacyFallback.googleMapsUrl, contracts.BUSINESS_SETTINGS.googleMapsUrl);
  assert.equal(legacyFallback.googleMapsEmbedUrl, contracts.BUSINESS_SETTINGS.googleMapsEmbedUrl);
  assert.equal(legacyFallback.googlePlaceId, 'ChIJ2SxLO_swrI8RKu_D0DxabMU');
  assert.equal(legacyFallback.geo.latitude, 16.470461);
  assert.equal(legacyFallback.geo.longitude, 79.4328846);

  assert.equal(
    contracts.isLegacyGoogleMapsUrl('https://www.google.com/maps/dir/?api=1&destination=16.470440762015613,79.43290008632346'),
    true,
  );
  assert.equal(
    contracts.isLegacyGoogleMapsUrl(contracts.BUSINESS_SETTINGS.googleMapsUrl),
    false,
  );
  assert.equal(
    contracts.updateSiteSettingsSchema.safeParse({
      googleMapsUrl: 'https://www.google.com/maps/dir/?api=1&destination=16.470440762015613,79.43290008632346',
    }).success,
    false,
  );

  const customPreserved = contracts.resolveBusinessSettings({
    googleMapsUrl: 'https://www.google.com/maps/dir/?api=1&destination=ServiceDunia+Macherla',
    googleMapsEmbedUrl: contracts.BUSINESS_SETTINGS.googleMapsEmbedUrl,
  });
  assert.equal(customPreserved.googleMapsUrl, 'https://www.google.com/maps/dir/?api=1&destination=ServiceDunia+Macherla');
});
