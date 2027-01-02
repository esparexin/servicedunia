import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import * as esm from '../dist/esm/index.js';

const require = createRequire(import.meta.url);
const cjs = require('../dist/cjs/index.js');

test('canonical domain SSOT is https://www.servicedunia.com across ESM and CJS builds', () => {
  assert.equal(esm.CANONICAL_SITE_URL, 'https://www.servicedunia.com');
  assert.equal(esm.BUSINESS_SETTINGS.domain, 'https://www.servicedunia.com');
  assert.equal(esm.BUSINESS_SETTINGS.deskDomain, 'https://desk.servicedunia.com');
  assert.equal(cjs.BUSINESS_SETTINGS.domain, 'https://www.servicedunia.com');
  assert.equal(esm.resolveBusinessSettings({}).domain, 'https://www.servicedunia.com');
});

test('isPermittedCanonicalUrl and normalizeCanonicalUrl safely upgrade legacy apex while rejecting external/private URLs', () => {
  assert.equal(esm.isPermittedCanonicalUrl(undefined), true);
  assert.equal(esm.isPermittedCanonicalUrl(null), true);
  assert.equal(esm.isPermittedCanonicalUrl(''), true);
  assert.equal(esm.isPermittedCanonicalUrl('   '), false);
  assert.equal(esm.isPermittedCanonicalUrl('//evil.example.com/x'), false);
  assert.equal(esm.isPermittedCanonicalUrl('https://servicedunia.vercel.app/services'), false);
  assert.equal(esm.isPermittedCanonicalUrl('http://www.servicedunia.com/services'), false);
  assert.equal(esm.isPermittedCanonicalUrl('https://servicedunia.com.evil.com/services'), false);
  assert.equal(esm.isPermittedCanonicalUrl('https://servicedunia.com@evil.com/services'), false);
  assert.equal(esm.isPermittedCanonicalUrl('https://www.servicedunia.com:8443/services'), false);
  assert.equal(esm.isPermittedCanonicalUrl('/admin/dashboard'), false);
  assert.equal(esm.isPermittedCanonicalUrl('https://www.servicedunia.com/desk/job-sheets'), false);
  assert.equal(esm.isPermittedCanonicalUrl('https://servicedunia.com/jobsheet/abc'), false);
  assert.equal(esm.isPermittedCanonicalUrl('/api/public/services'), false);

  assert.equal(esm.normalizeCanonicalUrl(undefined), undefined);
  assert.equal(esm.normalizeCanonicalUrl(null), undefined);
  assert.equal(esm.normalizeCanonicalUrl('  '), undefined);
  assert.equal(esm.normalizeCanonicalUrl('/services/laptop-repair'), '/services/laptop-repair');
  assert.equal(
    esm.normalizeCanonicalUrl('https://servicedunia.com/services/laptop-repair'),
    'https://www.servicedunia.com/services/laptop-repair',
  );
  assert.equal(
    esm.normalizeCanonicalUrl('https://servicedunia.com'),
    'https://www.servicedunia.com/',
  );
  assert.equal(esm.normalizeCanonicalUrl('https://evil.example.com/phish'), undefined);
});

test('resolveCanonicalUrl and normalizeConfiguredSiteUrl always resolve canonical www origin', () => {
  assert.equal(esm.resolveCanonicalUrl('/'), 'https://www.servicedunia.com/');
  assert.equal(
    esm.resolveCanonicalUrl('/services/laptop-repair', 'https://servicedunia.com/services/laptop-repair'),
    'https://www.servicedunia.com/services/laptop-repair',
  );
  assert.equal(
    esm.resolveCanonicalUrl('/services/laptop-repair', '/services/laptop-repair'),
    'https://www.servicedunia.com/services/laptop-repair',
  );
  assert.equal(
    esm.resolveCanonicalUrl('/services/laptop-repair', 'https://servicedunia.vercel.app/services/laptop-repair'),
    'https://www.servicedunia.com/services/laptop-repair',
  );

  assert.equal(esm.normalizeConfiguredSiteUrl('https://servicedunia.com/'), 'https://www.servicedunia.com');
  assert.equal(
    esm.normalizeConfiguredSiteUrl('https://servicedunia.com/api/revalidate'),
    'https://www.servicedunia.com/api/revalidate',
  );
  assert.equal(esm.normalizeConfiguredSiteUrl('http://localhost:3000/'), 'http://localhost:3000');
  assert.equal(esm.normalizeConfiguredSiteUrl(''), 'https://www.servicedunia.com');
});

test('publicQuoteProductSchema supports optional ISO updatedAt while strictly rejecting pricing fields', () => {
  const base = {
    id: '507f1f77bcf86cd799439011',
    slug: '4mp-dome-camera',
    name: '4MP Dome Camera',
    model: null,
    description: null,
    unit: 'piece',
    specifications: {},
    brand: null,
    categories: [],
    variants: [],
    images: [],
  };
  assert.equal(esm.publicQuoteProductSchema.safeParse(base).success, true);
  assert.equal(
    esm.publicQuoteProductSchema.safeParse({ ...base, updatedAt: '2026-12-15T10:00:00.000Z' }).success,
    true,
  );
  assert.equal(esm.publicQuoteProductSchema.safeParse({ ...base, updatedAt: 'not-a-date' }).success, false);
  assert.equal(esm.publicQuoteProductSchema.safeParse({ ...base, updatedAt: null }).success, false);
  assert.equal(esm.publicQuoteProductSchema.safeParse({ ...base, offerPricePaise: 1000 }).success, false);
});
