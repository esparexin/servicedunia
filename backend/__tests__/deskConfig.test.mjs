import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const DeviceBrand = require('../src/models/deviceBrand.model.js');
const DeskConfig = require('../src/models/deskConfig.model.js');
const Setting = require('../src/models/setting.model.js');
const deskConfigService = require('../src/services/deskConfig.service.js');
const { DEFAULT_COMMON_PROBLEM_PRESETS, mapSeedBrandsForInsert } = require('../src/services/deskConfigDefaults.js');

test('deskConfigService.listBrands separates public PUBLISHED scope from deskEnabled scope', async () => {
  const origConfigFindOne = DeskConfig.findOne;
  const origCount = DeviceBrand.countDocuments;
  const origFind = DeviceBrand.find;
  const captured = [];

  DeskConfig.findOne = async () => ({ key: 'default' });
  DeviceBrand.countDocuments = async () => 5;
  DeviceBrand.find = (filter) => {
    captured.push(filter);
    return { sort: async () => [] };
  };

  try {
    await deskConfigService.listBrands({ scope: 'public', deviceType: 'LAPTOP' });
    await deskConfigService.listBrands({ scope: 'desk', deviceType: 'CCTV' });
    await deskConfigService.listBrands({ scope: 'admin' });

    assert.deepEqual(captured[0], { publicStatus: 'PUBLISHED', deviceTypes: 'LAPTOP' });
    assert.deepEqual(captured[1], { deskEnabled: true, deviceTypes: 'CCTV' });
    assert.deepEqual(captured[2], {});
  } finally {
    DeskConfig.findOne = origConfigFindOne;
    DeviceBrand.countDocuments = origCount;
    DeviceBrand.find = origFind;
  }
});

test('deskConfigService.getPublicBrandBySlug only returns PUBLISHED brands and throws 404 otherwise', async () => {
  const origConfigFindOne = DeskConfig.findOne;
  const origCount = DeviceBrand.countDocuments;
  const origFindOne = DeviceBrand.findOne;

  DeskConfig.findOne = async () => ({ key: 'default' });
  DeviceBrand.countDocuments = async () => 5;
  DeviceBrand.findOne = async (filter) => (filter.slug === 'dell' ? { slug: 'dell', publicStatus: 'PUBLISHED' } : null);

  try {
    const ok = await deskConfigService.getPublicBrandBySlug('dell');
    assert.equal(ok.slug, 'dell');
    await assert.rejects(() => deskConfigService.getPublicBrandBySlug('canon'), { status: 404 });
  } finally {
    DeskConfig.findOne = origConfigFindOne;
    DeviceBrand.countDocuments = origCount;
    DeviceBrand.findOne = origFindOne;
  }
});

test('deskConfigService enforces SUPER_ADMIN for public brand publication while keeping deskEnabled independent', async () => {
  const origFindOne = DeviceBrand.findOne;
  const origCreate = DeviceBrand.create;
  const origFindById = DeviceBrand.findById;

  DeviceBrand.findOne = async () => null;
  DeviceBrand.create = async (doc) => ({ _id: 'b1', ...doc });
  DeviceBrand.findById = async () => ({
    _id: 'b1',
    name: 'Dell',
    slug: 'dell',
    deviceTypes: ['LAPTOP'],
    deskEnabled: true,
    publicStatus: 'DRAFT',
    save: async function save() { return this; },
  });

  try {
    const regularAdmin = { _id: 'a1', role: 'ADMIN' };
    const superAdmin = { _id: 'sa1', role: 'SUPER_ADMIN' };

    await assert.rejects(
      () => deskConfigService.createBrand({ name: 'Dell', deviceTypes: ['LAPTOP'], publicStatus: 'PUBLISHED' }, regularAdmin),
      { status: 403 },
    );

    await assert.rejects(
      () => deskConfigService.updateBrandPublicStatus('b1', 'PUBLISHED', regularAdmin),
      { status: 403 },
    );

    const updated = await deskConfigService.updateBrandPublicStatus('b1', 'PUBLISHED', superAdmin);
    assert.equal(updated.publicStatus, 'PUBLISHED');
    assert.equal(updated.deskEnabled, true);

    const createdBrand = await deskConfigService.createBrand(
      {
        name: 'Dell',
        deviceTypes: ['LAPTOP'],
        modelFamilies: [
          { name: 'Latitude', deviceType: 'LAPTOP' },
          { name: 'latitude', deviceType: 'LAPTOP' },
          { name: 'XPS', deviceType: 'LAPTOP' },
        ],
      },
      regularAdmin,
    );
    assert.deepEqual(createdBrand.modelFamilies, [
      { name: 'Latitude', deviceType: 'LAPTOP' },
      { name: 'XPS', deviceType: 'LAPTOP' },
    ]);
  } finally {
    DeviceBrand.findOne = origFindOne;
    DeviceBrand.create = origCreate;
    DeviceBrand.findById = origFindById;
  }
});

test('deskConfigService.getDeskBootstrap aggregates backend config, prefixes, and settings', async () => {
  const origConfigFindOne = DeskConfig.findOne;
  const origCount = DeviceBrand.countDocuments;
  const origFind = DeviceBrand.find;
  const origSettingFindOne = Setting.findOne;

  DeskConfig.findOne = async () => ({
    enabledDeviceTypes: ['LAPTOP', 'DESKTOP'],
    enabledFulfillmentModes: ['WALK_IN'],
    enabledPaymentMethods: ['CASH', 'UPI'],
    physicalConditionPresets: ['Good / Normal wear'],
    receivedAccessoriesPresets: ['Charger / Power adapter'],
    warrantyDurationPresets: [30, 90],
    defaultWarrantyDays: 30,
    nonGstNotice: 'Non-GST Bill',
    updatedAt: '2026-12-10T00:00:00.000Z',
  });
  DeviceBrand.countDocuments = async () => 1;
  DeviceBrand.find = () => ({ sort: async () => [{ _id: 'b1', name: 'Dell', slug: 'dell', deviceTypes: ['LAPTOP'], deskEnabled: true, publicStatus: 'DRAFT', sortOrder: 1 }] });
  Setting.findOne = async () => ({ brandName: 'ServiceDunia', city: 'Macherla', district: 'Palnadu' });

  try {
    const bootstrap = await deskConfigService.getDeskBootstrap();
    assert.equal(bootstrap.prefixes.jobSheet, 'JS');
    assert.equal(bootstrap.prefixes.bill, 'BILL');
    assert.equal(bootstrap.prefixes.receipt, 'RCPT');
    assert.equal(bootstrap.approvalRequestTtlHours, 72);
    assert.equal(bootstrap.postClosureAccessDays, 90);
    assert.equal(bootstrap.business.brandName, 'ServiceDunia');
    assert.equal(bootstrap.brands[0].name, 'Dell');
    assert.ok(Array.isArray(bootstrap.config.commonProblemPresets) && bootstrap.config.commonProblemPresets.length >= 15);
  } finally {
    DeskConfig.findOne = origConfigFindOne;
    DeviceBrand.countDocuments = origCount;
    DeviceBrand.find = origFind;
    Setting.findOne = origSettingFindOne;
  }
});

test('DEFAULT_DEVICE_BRANDS keeps Apple under MacBook Repair and covers candidate non-Apple laptop brands', () => {
  const brands = mapSeedBrandsForInsert();
  const bySlug = new Map(brands.map((b) => [b.slug, b]));
  assert.ok(!bySlug.get('apple').deviceTypes.includes('LAPTOP'), 'Apple laptops belong under MacBook Repair');
  const expectedLaptopBrands = [
    'dell', 'hp', 'lenovo', 'asus', 'acer', 'msi', 'samsung',
    'microsoft', 'lg', 'toshiba-dynabook', 'fujitsu', 'sony-vaio',
    'xiaomi-redmi', 'honor', 'realme',
  ];
  for (const slug of expectedLaptopBrands) {
    const brand = bySlug.get(slug);
    assert.ok(brand, `Missing candidate laptop brand: ${slug}`);
    assert.ok(brand.deviceTypes.includes('LAPTOP'), `${slug} must include LAPTOP deviceType`);
    assert.equal(brand.publicStatus, 'DRAFT', `${slug} must default to DRAFT`);
    assert.ok(brand.modelFamilies.length > 0, `${slug} should include canonical modelFamilies`);
  }
  const presetKeys = new Set(DEFAULT_COMMON_PROBLEM_PRESETS.map((p) => p.key));
  assert.ok(presetKeys.has('audio_webcam_fault') && presetKeys.has('windows_software_issue'));
});
