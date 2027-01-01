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
  assert.match(url, /^https:\/\/wa\.me\/917901546167\?text=Free%20diagnosis%20please$/);
  assert.equal(esmContracts.BUSINESS_SETTINGS.phoneDisplay, '+91 79015 46167');
  assert.equal(esmContracts.BUSINESS_SETTINGS.phoneHref, 'tel:+917901546167');
  assert.equal(esmContracts.BUSINESS_SETTINGS.whatsappNumber, '917901546167');
  assert.equal(esmContracts.BUSINESS_SETTINGS.geo.latitude, 16.470440762015613);
  assert.equal(esmContracts.BUSINESS_SETTINGS.geo.longitude, 79.43290008632346);
  assert.ok(esmContracts.BUSINESS_SETTINGS.googleMapsUrl.startsWith('https://www.google.com/maps/dir/?api=1&destination='));
  assert.ok(esmContracts.BUSINESS_SETTINGS.googleMapsEmbedUrl.startsWith('https://www.google.com/maps/embed?pb='));
  assert.ok(esmContracts.BUSINESS_SETTINGS.googleMapsEmbedUrl.includes('ServiceDunia'));
  assert.equal(esmContracts.BUSINESS_SETTINGS.googleBusinessProfileUrl, 'https://www.google.com/maps?cid=14225844540203593514');
  assert.equal(esmContracts.BUSINESS_SETTINGS.domain, 'https://www.servicedunia.com');
  assert.equal(esmContracts.API_ENDPOINTS.PUBLIC.ABOUT, '/public/about');

  const resolved = esmContracts.resolveBusinessSettings({
    phoneDisplay: '+91 90000 11111',
    whatsappNumber: '919000011111',
    city: 'Macherla',
  });
  assert.equal(resolved.phoneHref, 'tel:+919000011111');
  assert.equal(resolved.whatsappDisplay, '+91 90000 11111');
  assert.match(resolved.whatsappUrl, /^https:\/\/wa\.me\/919000011111\?/);

  const brand = esmContracts.resolveBrandAssets({});
  assert.ok(brand.headerLogo.includes('servicedunia/branding/'));
  assert.equal(brand.fallbackLogo, '/logo.png');
  assert.equal(brand.favicon, '/icon.png');
  assert.equal(brand.fallbackFavicon, '/icon.png');
  assert.equal(esmContracts.BRAND_ASSETS.palette.primaryBlue, '#008cbb');
  assert.equal(esmContracts.BRAND_ASSETS.palette.greenAccent, '#27bb36');
  assert.equal(esmContracts.BRAND_ASSETS.palette.accessibleGreen, '#177820');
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
    tags: ['SSD', 'Laptop Upgrade'],
  });
  assert.equal(validBlog.success, true);
  assert.equal(
    esmContracts.updatePublicationStatusSchema.safeParse({ status: 'PUBLISHED' }).success,
    true,
  );
  assert.equal(
    esmContracts.updateAboutStatusSchema.safeParse({ status: 'ARCHIVED' }).success,
    false,
  );
  assert.equal(
    esmContracts.createCategorySchema.safeParse({ name: 'Laptop Repair', status: 'DRAFT' }).success,
    true,
  );

  const validSettings = esmContracts.updateSiteSettingsSchema.safeParse({
    brandName: 'ServiceDunia',
    city: 'Macherla',
    gtmId: 'GTM-TEST123',
  });
  assert.equal(validSettings.success, true);

  const emptyAnalytics = esmContracts.resolveAnalyticsConfig({});
  assert.deepEqual(emptyAnalytics, { gtmId: '', ga4MeasurementId: '', gscVerification: '', bingVerification: '' });

  const validatedAnalytics = esmContracts.resolveAnalyticsConfig({
    gtmId: 'invalid-script-tag',
    ga4MeasurementId: 'G-VALID1234',
    gscVerification: 'gsc-token',
    bingVerification: 'bing-token',
  });
  assert.equal(validatedAnalytics.gtmId, '');
  assert.equal(validatedAnalytics.ga4MeasurementId, 'G-VALID1234');
  assert.equal(validatedAnalytics.gscVerification, 'gsc-token');
  assert.equal(validatedAnalytics.bingVerification, 'bing-token');

  const resolvedLocation = esmContracts.resolveBusinessSettings({
    city: 'Macherla',
    district: 'Palnadu',
    serviceAreas: [
      { name: 'Macherla', district: 'Palnadu', state: 'Andhra Pradesh', status: 'PUBLISHED', isPrimary: true },
      { name: 'Nagarjuna Sagar', district: 'Palnadu / Nalgonda', state: '', status: 'DRAFT', isPrimary: false },
    ],
  });
  assert.deepEqual(resolvedLocation.serviceAreas, ['Macherla', 'Palnadu']);
  assert.equal(esmContracts.seoSchema.safeParse({ canonicalUrl: '/services/laptop-repair' }).success, true);
  assert.equal(esmContracts.seoSchema.safeParse({ canonicalUrl: 'https://www.servicedunia.com/services/laptop-repair' }).success, true);
  const apexParsed = esmContracts.seoSchema.safeParse({ canonicalUrl: 'https://servicedunia.com/services/laptop-repair' });
  assert.equal(apexParsed.success, true);
  assert.equal(apexParsed.data.canonicalUrl, 'https://www.servicedunia.com/services/laptop-repair');
  assert.equal(esmContracts.seoSchema.safeParse({ canonicalUrl: 'https://evil.example.com/phish' }).success, false);
  assert.equal(esmContracts.seoSchema.safeParse({ canonicalUrl: '/admin/dashboard' }).success, false);

  const unconfirmedCust = esmContracts.createCustomerSchema.safeParse({
    name: 'Ramesh',
    phone: '9876543210',
    email: 'ramesh@example.com',
    emailConfirmedWithCustomer: false,
  });
  assert.equal(unconfirmedCust.success, false);

  const validDevice = esmContracts.createDeviceSchema.safeParse({
    customerId: '507f1f77bcf86cd799439011',
    deviceType: 'MACBOOK',
    brand: 'Apple',
  });
  assert.equal(validDevice.success, true);
  assert.equal(
    esmContracts.createDeviceSchema.safeParse({
      customerId: '507f1f77bcf86cd799439011',
      deviceType: 'CCTV',
      brand: 'Hikvision',
    }).success,
    true,
  );
  assert.equal(esmContracts.FULFILLMENT_MODES.DOORSTEP, 'DOORSTEP');
  assert.equal(
    esmContracts.createJobSheetSchema.safeParse({
      customerId: '507f1f77bcf86cd799439011',
      deviceId: '507f1f77bcf86cd799439012',
      fulfillmentMode: 'PICKUP_DELIVERY',
      reportedProblem: 'No display on boot',
    }).success,
    true,
  );
  assert.equal(esmContracts.API_ENDPOINTS.PUBLIC.JOB_SHEET_BY_TOKEN('abc'), '/public/jobsheets/abc');
  assert.equal(esmContracts.DOCUMENT_PREFIXES.BILL, 'BILL');
  assert.equal(esmContracts.PAYMENT_METHODS.CASH, 'CASH');
  assert.equal(esmContracts.PAYMENT_METHODS.UPI, 'UPI');
  assert.equal(
    esmContracts.recordPaymentSchema.safeParse({ method: 'CARD', paymentType: 'FULL', amount: 500 }).success,
    false,
  );
  assert.equal(
    esmContracts.recordPaymentSchema.safeParse({ method: 'UPI', paymentType: 'FULL', amount: 500 }).success,
    true,
  );
  assert.equal(
    esmContracts.reversePaymentSchema.safeParse({ reason: 'ok' }).success,
    false,
  );
  assert.equal(esmContracts.API_ENDPOINTS.ADMIN.DESK_CONFIG, '/admin/desk/config');
  assert.equal(esmContracts.API_ENDPOINTS.PUBLIC.BRANDS, '/public/brands');
  assert.equal(
    esmContracts.createDeviceBrandSchema.safeParse({
      name: 'Framework',
      deviceTypes: ['LAPTOP'],
      modelFamilies: [{ name: 'Framework 13', deviceType: 'LAPTOP' }],
    }).success,
    true,
  );
  assert.equal(
    esmContracts.createDeviceBrandSchema.safeParse({
      name: 'Framework',
      deviceTypes: ['LAPTOP'],
      modelFamilies: [{ name: 'Bad', deviceType: 'INVALID_TYPE' }],
    }).success,
    false,
  );
  assert.equal(
    esmContracts.createDeviceBrandSchema.safeParse({ name: 'Empty', deviceTypes: [] }).success,
    false,
  );
  assert.equal(
    esmContracts.updateBrandPublicStatusSchema.safeParse({ publicStatus: 'PUBLISHED' }).success,
    true,
  );
  assert.equal(
    esmContracts.updateDeskConfigSchema.safeParse({
      defaultWarrantyDays: 90,
      warrantyDurationPresets: [30, 90],
      commonProblemPresets: [{ key: 'no_power', label: 'Device not turning on', deviceTypes: ['LAPTOP', 'DESKTOP'] }],
    }).success,
    true,
  );
  assert.equal(
    esmContracts.updateDeskConfigSchema.safeParse({
      commonProblemPresets: [{ key: 'no_power', label: 'Device not turning on', deviceTypes: [] }],
    }).success,
    false,
  );
  assert.equal(
    esmContracts.createServiceSchema.safeParse({
      title: 'Screen Replacement',
      categoryId: '507f1f77bcf86cd799439011',
      deviceTypes: ['LAPTOP'],
      supportedBrands: ['507f1f77bcf86cd799439012'],
      supportedModelFamilies: ['Latitude', 'ThinkPad'],
      symptomKeys: ['display_damage'],
      isSpecialist: false,
    }).success,
    true,
  );
  assert.equal(
    esmContracts.createBlogSchema.safeParse({
      title: 'Laptop Hinge Repair Guide',
      content: '## Symptoms\n- Loose hinge',
      quickAnswer: 'Reinforce mounts early before screen damage occurs.',
      imageAlt: 'Laptop hinge mount inspection on workbench',
      relatedServiceSlugs: ['laptop-hinge-body-casing-repair-macherla'],
      relatedBrandSlugs: ['dell', 'hp'],
    }).success,
    true,
  );
  assert.equal(esmContracts.API_ENDPOINTS.ADMIN.LOGOUT, '/admin/logout');
  assert.equal(esmContracts.PASSWORD_POLICY.MIN_LENGTH, 15);
  assert.equal(esmContracts.PASSWORD_POLICY.MAX_UTF8_BYTES, 72);
  assert.equal(esmContracts.loginSchema.safeParse({ email: 'a@b.com', password: 'legacy6' }).success, true);
  assert.equal(esmContracts.createAdminSchema.safeParse({ email: 'a@b.com', password: 'short14chars!!' }).success, false);
  assert.equal(esmContracts.createAdminSchema.safeParse({ email: 'a@b.com', password: 'valid-fifteen-plus-chars' }).success, true);
  assert.equal(esmContracts.createAdminSchema.safeParse({ email: 'a@b.com', password: 'a'.repeat(73) }).success, false);
  assert.equal(esmContracts.createAdminSchema.safeParse({ email: 'a@b.com', password: '😀'.repeat(19) }).success, false);
  assert.equal(esmContracts.updateAdminSchema.safeParse({ isActive: false }).success, true);
  assert.equal(esmContracts.updateAdminSchema.safeParse({ password: 'too-short' }).success, false);
});

test('centralized Indian mobile validation, normalization, lookup variants, and shared schema mapper', () => {
  const validInputs = [
    '9876543210',
    '98765 43210',
    '987-654-3210',
    '+919876543210',
    '+91 98765 43210',
    '+91-98765-43210',
    '09876543210',
    '0 98765 43210',
    '919876543210',
    '91 98765 43210',
    '6000000000',
  ];
  for (const input of validInputs) {
    assert.equal(esmContracts.normalizeIndianMobile(input), '9876543210'.startsWith(input[0]) || input.includes('98765') ? '9876543210' : '6000000000', `Expected valid Indian mobile for "${input}"`);
  }

  const invalidCases = [
    ['', esmContracts.INDIAN_MOBILE_MESSAGES.REQUIRED],
    ['   ', esmContracts.INDIAN_MOBILE_MESSAGES.REQUIRED],
    ['98765abcde', esmContracts.INDIAN_MOBILE_MESSAGES.MALFORMED],
    ['++919876543210', esmContracts.INDIAN_MOBILE_MESSAGES.MALFORMED],
    ['+91--9876543210', esmContracts.INDIAN_MOBILE_MESSAGES.MALFORMED],
    ['9876543210-', esmContracts.INDIAN_MOBILE_MESSAGES.MALFORMED],
    ['+1 9876543210', esmContracts.INDIAN_MOBILE_MESSAGES.UNSUPPORTED_COUNTRY_CODE],
    ['+44 7911123456', esmContracts.INDIAN_MOBILE_MESSAGES.UNSUPPORTED_COUNTRY_CODE],
    ['987654321', esmContracts.INDIAN_MOBILE_MESSAGES.INVALID_LENGTH],
    ['98852857466666666', esmContracts.INDIAN_MOBILE_MESSAGES.INVALID_LENGTH],
    ['00919876543210', esmContracts.INDIAN_MOBILE_MESSAGES.INVALID_LENGTH],
    ['5876543210', esmContracts.INDIAN_MOBILE_MESSAGES.INVALID_START],
    ['05876543210', esmContracts.INDIAN_MOBILE_MESSAGES.INVALID_START],
    ['+91 5876543210', esmContracts.INDIAN_MOBILE_MESSAGES.INVALID_START],
  ];
  for (const [input, expectedMessage] of invalidCases) {
    const res = esmContracts.parseIndianMobile(input);
    assert.equal(res.ok, false, `Expected "${input}" to be rejected`);
    assert.equal(res.message, expectedMessage);
    assert.equal(esmContracts.normalizeIndianMobile(input), null);
  }

  assert.deepEqual(esmContracts.getIndianMobileLookupVariants('+91 98765 43210'), [
    '9876543210',
    '919876543210',
    '09876543210',
  ]);
  assert.deepEqual(esmContracts.getIndianMobileLookupVariants('+91 7799'), ['917799', '7799']);

  const parsedCustomer = esmContracts.parseWithContractSchema(esmContracts.createCustomerSchema, {
    name: '  Swapna  ',
    phone: '+91 98765-43210',
    email: 'SWAPNA@EXAMPLE.COM',
    emailConfirmedWithCustomer: true,
  });
  assert.equal(parsedCustomer.ok, true);
  assert.equal(parsedCustomer.data.phone, '9876543210');
  assert.equal(parsedCustomer.data.email, 'swapna@example.com');

  const invalidCustomer = cjsContracts.parseWithContractSchema(cjsContracts.createCustomerSchema, {
    name: 'A',
    phone: '98852857466666666',
    email: 'bad-email',
    emailConfirmedWithCustomer: false,
  });
  assert.equal(invalidCustomer.ok, false);
  assert.equal(invalidCustomer.fieldErrors.phone, esmContracts.INDIAN_MOBILE_MESSAGES.INVALID_LENGTH);
  assert.ok(invalidCustomer.fieldErrors.name);
  assert.ok(invalidCustomer.fieldErrors.email);
  assert.ok(invalidCustomer.fieldErrors.emailConfirmedWithCustomer);

  assert.equal(
    esmContracts.validateContractField(
      esmContracts.createCustomerSchema,
      { name: 'Swapna', phone: '98852857466666666', email: 'a@b.com', emailConfirmedWithCustomer: true },
      'phone',
    ),
    esmContracts.INDIAN_MOBILE_MESSAGES.INVALID_LENGTH,
  );
  assert.equal(
    esmContracts.updateCustomerSchema.safeParse({ phone: '09876543210' }).data.phone,
    '9876543210',
  );
});
