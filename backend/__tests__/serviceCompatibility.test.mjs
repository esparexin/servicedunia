import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const DeviceBrand = require('../src/models/deviceBrand.model.js');
const Service = require('../src/models/service.model.js');
const serviceService = require('../src/services/service.service.js');

test('serviceService validates supportedBrands against DeviceBrand registry and deduplicates compatibility arrays', async () => {
  const origBrandFind = DeviceBrand.find;
  const origSvcFindOne = Service.findOne;
  const origSvcCreate = Service.create;

  DeviceBrand.find = (q) => ({
    select: async () => (q._id.$in.includes('507f1f77bcf86cd799439012') ? [{ _id: '507f1f77bcf86cd799439012' }] : []),
  });
  Service.findOne = async () => null;
  Service.create = async (doc) => ({ _id: 's-compat', ...doc });

  try {
    await assert.rejects(
      () =>
        serviceService.create(
          {
            title: 'Invalid Brand Service',
            categoryId: '507f1f77bcf86cd799439011',
            supportedBrands: ['507f1f77bcf86cd799439099'],
          },
          'adm1',
          { _id: 'adm1', role: 'ADMIN' },
        ),
      { status: 400 },
    );

    const created = await serviceService.create(
      {
        title: 'Valid Compat Service',
        categoryId: '507f1f77bcf86cd799439011',
        deviceTypes: ['LAPTOP', 'LAPTOP'],
        supportedBrands: ['507f1f77bcf86cd799439012', '507f1f77bcf86cd799439012'],
        supportedModelFamilies: ['Latitude', 'latitude', 'XPS'],
        symptomKeys: ['no_display', 'NO_DISPLAY'],
        isSpecialist: true,
      },
      'adm1',
      { _id: 'adm1', role: 'ADMIN' },
    );
    assert.deepEqual(created.deviceTypes, ['LAPTOP']);
    assert.deepEqual(created.supportedBrands, ['507f1f77bcf86cd799439012']);
    assert.deepEqual(created.supportedModelFamilies, ['Latitude', 'XPS']);
    assert.deepEqual(created.symptomKeys, ['no_display']);
    assert.equal(created.isSpecialist, true);
  } finally {
    DeviceBrand.find = origBrandFind;
    Service.findOne = origSvcFindOne;
    Service.create = origSvcCreate;
  }
});