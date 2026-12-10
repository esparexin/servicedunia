import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import * as esmContracts from '../dist/esm/index.js';

const require = createRequire(import.meta.url);
const cjsContracts = require('../dist/cjs/index.js');

test('CJS and ESM builds expose identical canonical enums and endpoints', () => {
  assert.deepEqual(cjsContracts.ROLES, esmContracts.ROLES);
  assert.deepEqual(cjsContracts.BOOKING_STATUS, esmContracts.BOOKING_STATUS);
  assert.equal(cjsContracts.API_ENDPOINTS.ADMIN.LOGIN, '/admin/login');
  assert.equal(esmContracts.API_ENDPOINTS.PUBLIC.SERVICES, '/public/services');
});

test('WhatsApp builder and business settings return canonical values', () => {
  const url = esmContracts.buildWhatsAppUrl('Free diagnosis please');
  assert.match(url, /^https:\/\/wa\.me\/919876543210\?text=Free%20diagnosis%20please$/);
  assert.equal(esmContracts.BUSINESS_SETTINGS.domain, 'https://servicedunia.com');
  assert.equal(esmContracts.API_ENDPOINTS.PUBLIC.ABOUT, '/public/about');

  const resolved = esmContracts.resolveBusinessSettings({
    phoneDisplay: '+91 90000 11111',
    whatsappNumber: '919000011111',
    city: 'Macherla',
  });
  assert.equal(resolved.phoneHref, 'tel:+919000011111');
  assert.match(resolved.whatsappUrl, /^https:\/\/wa\.me\/919000011111\?/);
});

test('shared Zod schemas validate valid payloads and reject invalid inputs', () => {
  const validService = esmContracts.createServiceSchema.safeParse({
    title: 'Laptop Screen Replacement',
    categoryId: '507f1f77bcf86cd799439011',
  });
  assert.equal(validService.success, true);

  const missingCat = esmContracts.createServiceSchema.safeParse({ title: 'No Category' });
  assert.equal(missingCat.success, false);

  const validBlog = esmContracts.createBlogSchema.safeParse({
    title: 'SSD Guide',
    content: 'Upgrade to SSD for better speed.',
    contentType: 'knowledge_base',
    status: 'ARCHIVED',
  });
  assert.equal(validBlog.success, true);

  const validSettings = esmContracts.updateSiteSettingsSchema.safeParse({
    brandName: 'ServiceDunia',
    city: 'Macherla',
    gtmId: 'GTM-TEST123',
  });
  assert.equal(validSettings.success, true);
});
