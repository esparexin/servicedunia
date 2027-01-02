import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { quoteImportBatchDetailResponseSchema } = require('@servicedunia/contracts');
const {
  mapAdminJobSheetDto,
  mapBookingDto,
  mapCustomerDto,
  mapDeviceBrandDto,
  mapDeviceDto,
} = require('../src/mappers/operations.mapper.js');

test('operations.mapper enforces Zod DTO schemas, strips tokenHash/nulls/internal flags, and flattens access metadata', () => {
  const cust = mapCustomerDto({
    _id: '507f1f77bcf86cd799439011',
    name: 'Ravi',
    phone: '9876543210',
    email: 'ravi@example.com',
    contactRevision: 2,
    emailConfirmedAt: null,
    contactAudit: [{ field: 'email' }],
    isDeleted: false,
    normalizedPhone: '9876543210',
    createdAt: new Date('2027-01-01T00:00:00.000Z'),
  });
  assert.equal('emailConfirmedAt' in cust, false);
  assert.equal('contactAudit' in cust, false);
  assert.equal('isDeleted' in cust, false);

  const dev = mapDeviceDto({
    _id: '507f1f77bcf86cd799439012',
    customer: cust._id,
    deviceType: 'LAPTOP',
    brand: 'Dell',
    model: null,
    isDeleted: false,
    createdAt: new Date('2027-01-01T00:00:00.000Z'),
  });
  assert.equal('model' in dev, false);
  assert.equal('isDeleted' in dev, false);

  const jsDto = mapAdminJobSheetDto(
    {
      _id: '507f1f77bcf86cd799439013',
      jobNumber: 'JS-0001',
      customer: cust,
      device: dev,
      reportedProblem: 'No power',
      lifecycleStatus: 'DIAGNOSIS',
      currentEstimateVersion: 1,
      estimates: [
        {
          version: 1,
          diagnosis: 'Bad jack',
          proposedRepair: 'Replace jack',
          lineItems: [],
          serviceTotal: 500,
          partsTotal: 0,
          totalEstimatedAmount: 500,
        },
      ],
      parentJobSheet: null,
      deliveredAt: null,
      closedAt: null,
      warranty: { applicable: false, startsAt: null, expiresAt: null },
      access: {
        tokenHash: 'secret-sha256-hash',
        tokenVersion: 1,
        issuedAt: new Date('2027-01-01T00:00:00.000Z'),
        expiresAt: null,
      },
      isDeleted: false,
      createdAt: new Date('2027-01-01T00:00:00.000Z'),
      updatedAt: new Date('2027-01-01T00:00:00.000Z'),
    },
    { approvalHistory: [{ _id: '507f1f77bcf86cd799439014', status: 'PENDING', estimateVersion: 1 }] },
  );
  assert.equal('access' in jsDto, false);
  assert.equal('isDeleted' in jsDto, false);
  assert.equal('deliveredAt' in jsDto, false);
  assert.equal('parentJobSheet' in jsDto, false);
  assert.equal(jsDto.currentEstimate?.version, 1);
  assert.equal(jsDto.approvalHistory?.[0]?.requestId, '507f1f77bcf86cd799439014');
  assert.ok(jsDto.accessIssuedAt);

  const brand = mapDeviceBrandDto({
    _id: '507f1f77bcf86cd799439015',
    name: 'Dell',
    slug: 'dell',
    deviceTypes: ['LAPTOP'],
    deskEnabled: true,
    publicStatus: 'PUBLISHED',
    slugLocked: true,
    sortOrder: 10,
  });
  assert.equal('slugLocked' in brand, false);

  const booking = mapBookingDto({
    _id: '507f1f77bcf86cd799439016',
    customerName: 'Asha',
    phone: '9876543210',
    service: null,
    status: 'pending',
    isDeleted: false,
    deletedAt: null,
    createdAt: new Date('2027-01-01T00:00:00.000Z'),
  });
  assert.equal('isDeleted' in booking, false);

  const detail = quoteImportBatchDetailResponseSchema.parse({
    id: '507f1f77bcf86cd799439017',
    templateVersion: 'v2',
    mode: 'create_only',
    status: 'completed',
    fileName: 'test.csv',
    totalRows: 1,
    validRows: 1,
    invalidRows: 0,
    appliedRows: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    errors: [],
    rows: [
      {
        id: '507f1f77bcf86cd799439018',
        batchId: '507f1f77bcf86cd799439017',
        rowNumber: 1,
        status: 'applied',
        rawData: {},
        errors: null,
      },
    ],
  });
  assert.equal(detail.rows.length, 1);
});
