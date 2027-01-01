import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { createCustomerSchema, updateCustomerSchema, ERROR_CODES, INDIAN_MOBILE_MESSAGES } = require('@servicedunia/contracts');
const validate = require('../src/middlewares/validate.middleware.js');
const Customer = require('../src/models/customer.model.js');
const Device = require('../src/models/device.model.js');
const JobSheet = require('../src/models/jobSheet.model.js');
const Sequence = require('../src/models/sequence.model.js');
const RepairApprovalRequest = require('../src/models/repairApprovalRequest.model.js');
const customerService = require('../src/services/customer.service.js');
const jobSheetService = require('../src/services/jobSheet.service.js');
const { hashToken } = require('../src/utils/tokens.js');

test('customerService.createCustomer prevents duplicate customers with 409', async () => {
  const origFindOne = Customer.findOne;
  Customer.findOne = async () => ({ _id: 'cust1', name: 'Existing', email: 'a@b.com' });
  try {
    await assert.rejects(
      () =>
        customerService.createCustomer({
          name: 'Dup',
          phone: '9876543210',
          email: 'a@b.com',
          emailConfirmedWithCustomer: true,
        }),
      { status: 409 },
    );
  } finally {
    Customer.findOne = origFindOne;
  }
});

test('customerService.updateCustomer revokes active Job Sheet tokens and supersedes pending approvals on contact change', async () => {
  const origFindById = Customer.findById;
  const origFindOne = Customer.findOne;
  const origJsUpdate = JobSheet.updateMany;
  const origAppUpdate = RepairApprovalRequest.updateMany;

  let revokedQuery = null;
  let supersededQuery = null;
  const fakeDoc = {
    _id: 'cust1',
    name: 'Ramesh',
    phone: '9876543210',
    normalizedPhone: '9876543210',
    email: 'old@example.com',
    contactRevision: 1,
    contactAudit: [],
    save: async () => fakeDoc,
  };

  Customer.findById = () => ({ select: async () => fakeDoc });
  Customer.findOne = async () => null;
  JobSheet.updateMany = async (filter, update) => {
    revokedQuery = { filter, update };
  };
  RepairApprovalRequest.updateMany = async (filter, update) => {
    supersededQuery = { filter, update };
  };

  try {
    await customerService.updateCustomer(
      'cust1',
      { email: 'new@example.com', emailConfirmedWithCustomer: true, reason: 'Corrected typo' },
      'admin1',
    );
    assert.equal(fakeDoc.contactRevision, 2);
    assert.equal(revokedQuery.update.$inc['access.tokenVersion'], 1);
    assert.equal(supersededQuery.update.$set.actionable, false);
    assert.equal(supersededQuery.update.$set.status, 'SUPERSEDED');
  } finally {
    Customer.findById = origFindById;
    Customer.findOne = origFindOne;
    JobSheet.updateMany = origJsUpdate;
    RepairApprovalRequest.updateMany = origAppUpdate;
  }
});

test('jobSheetService hashes viewToken at rest and strips internal notes in toPublicJobSheetDto', async () => {
  const origCustFind = Customer.findById;
  const origDevFind = Device.findById;
  const origSeqUpdate = Sequence.findOneAndUpdate;
  const origJsCreate = JobSheet.create;
  const origJsFindById = JobSheet.findById;

  let storedPayload = null;
  Customer.findById = async () => ({ _id: 'cust1', contactRevision: 1 });
  Device.findById = async () => ({ _id: 'dev1', customer: 'cust1' });
  Sequence.findOneAndUpdate = async () => ({ key: 'JOB_SHEET', value: 1 });
  JobSheet.create = async (payload) => {
    storedPayload = payload;
    return { _id: 'js1', ...payload };
  };
  JobSheet.findById = () => ({
    select: () => ({
      populate: () => ({
        populate: async () => ({
          _id: 'js1',
          ...storedPayload,
          customer: { name: 'Kiran', phone: '9876543210', email: 'kiran@example.com' },
          device: { deviceType: 'LAPTOP', brand: 'Dell', model: 'Latitude', serialOrImei: 'SN123' },
        }),
      }),
    }),
  });

  try {
    const created = await jobSheetService.createJobSheet(
      { customerId: 'cust1', deviceId: 'dev1', fulfillmentMode: 'DOORSTEP', reportedProblem: 'No display', staffNotes: 'Internal bench note' },
      'admin1',
    );

    assert.equal(created.jobSheet.jobNumber, 'JS-0001');
    assert.equal(storedPayload.fulfillmentMode, 'DOORSTEP');
    assert.ok(created.customerAccessUrl.includes('/jobsheet/'));
    assert.equal(storedPayload.access.tokenHash, hashToken(created.rawViewToken));
    assert.notEqual(storedPayload.access.tokenHash, created.rawViewToken);
    assert.equal(storedPayload.access.expiresAt, null);

    const publicDto = jobSheetService.toPublicJobSheetDto({
      ...storedPayload,
      internalNotes: 'Cost 500 only',
      expenses: [{ partDescription: 'Panel', quantity: 1, actualPurchaseCost: 1500 }],
      customer: { name: 'Kiran', phone: '9876543210', email: 'kiran@example.com' },
      device: { deviceType: 'LAPTOP', brand: 'Dell', model: 'Latitude', serialOrImei: 'SN123' },
    });

    assert.equal('internalNotes' in publicDto, false);
    assert.equal('staffNotes' in publicDto, false);
    assert.equal('expenses' in publicDto, false);
    assert.equal('access' in publicDto, false);
    assert.equal(publicDto.customerName, 'Kiran');
    assert.equal(publicDto.fulfillmentMode, 'DOORSTEP');
  } finally {
    Customer.findById = origCustFind;
    Device.findById = origDevFind;
    Sequence.findOneAndUpdate = origSeqUpdate;
    JobSheet.create = origJsCreate;
    JobSheet.findById = origJsFindById;
  }
});

test('backend validate middleware rejects invalid Indian mobile numbers and normalizes valid ones', () => {
  const mw = validate(createCustomerSchema);
  const mockRes = () => {
    const res = { statusCode: 200, body: null };
    res.status = (c) => ((res.statusCode = c), res);
    res.json = (p) => ((res.body = p), res);
    return res;
  };

  for (const [badPhone, expectedMsg] of [
    ['98852857466666666', INDIAN_MOBILE_MESSAGES.INVALID_LENGTH],
    ['+1 9876543210', INDIAN_MOBILE_MESSAGES.UNSUPPORTED_COUNTRY_CODE],
    ['5876543210', INDIAN_MOBILE_MESSAGES.INVALID_START],
    ['98765abcde', INDIAN_MOBILE_MESSAGES.MALFORMED],
  ]) {
    const req = {
      body: { name: 'Swapna', phone: badPhone, email: 'swapna@example.com', emailConfirmedWithCustomer: true },
      originalUrl: '/api/admin/customers',
    };
    const res = mockRes();
    let nextCalled = false;
    mw(req, res, () => { nextCalled = true; });
    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.code, ERROR_CODES.VALIDATION_ERROR);
    assert.equal(res.body.fieldErrors.phone, expectedMsg);
  }

  const goodReq = {
    body: { name: '  Swapna  ', phone: '+91 98765-43210', email: 'SWAPNA@EXAMPLE.COM', emailConfirmedWithCustomer: true },
    originalUrl: '/api/admin/customers',
  };
  const goodRes = mockRes();
  let passed = false;
  mw(goodReq, goodRes, () => { passed = true; });
  assert.equal(passed, true);
  assert.equal(goodReq.body.phone, '9876543210');
  assert.equal(goodReq.body.email, 'swapna@example.com');

  const patchMw = validate(updateCustomerSchema);
  const badPatchRes = mockRes();
  let patchNext = false;
  patchMw({ body: { phone: '01234567890' }, originalUrl: '/api/admin/customers/1' }, badPatchRes, () => { patchNext = true; });
  assert.equal(patchNext, false);
  assert.equal(badPatchRes.statusCode, 400);
  assert.equal(badPatchRes.body.fieldErrors.phone, INDIAN_MOBILE_MESSAGES.INVALID_START);
});

test('customerService normalizes phone, checks legacy lookup variants on create/search, and preserves legacy records on name edit', async () => {
  const origFindOne = Customer.findOne;
  const origCreate = Customer.create;
  const origFind = Customer.find;
  const origFindById = Customer.findById;

  let duplicateQuery = null;
  let createdPayload = null;
  Customer.findOne = async (filter) => {
    duplicateQuery = filter;
    return null;
  };
  Customer.create = async (payload) => {
    createdPayload = payload;
    return { _id: 'cust-new', ...payload };
  };

  try {
    await customerService.createCustomer({
      name: '  Swapna  ',
      phone: '+91 98765 43210',
      email: 'swapna@example.com',
      emailConfirmedWithCustomer: true,
    });
    assert.deepEqual(duplicateQuery.$or[1], {
      normalizedPhone: { $in: ['9876543210', '919876543210', '09876543210'] },
    });
    assert.equal(createdPayload.phone, '9876543210');
    assert.equal(createdPayload.normalizedPhone, '9876543210');

    let capturedSearchFilter = null;
    Customer.find = (filter) => {
      capturedSearchFilter = filter;
      return { sort: () => ({ limit: async () => [] }) };
    };
    await customerService.searchCustomers('+91 77994 86167');
    assert.ok(
      capturedSearchFilter.$or.some((cond) => cond.normalizedPhone && cond.normalizedPhone.test('7799486167')),
      'Search with +91 prefix must match canonical 10-digit normalizedPhone',
    );

    const legacyDoc = {
      _id: 'cust-legacy',
      name: 'Legacy Name',
      phone: '+91 98765 43210',
      normalizedPhone: '919876543210',
      email: 'legacy@example.com',
      contactRevision: 1,
      contactAudit: [],
      save: async () => legacyDoc,
    };
    Customer.findById = () => ({ select: async () => legacyDoc });
    await customerService.updateCustomer('cust-legacy', { name: 'Updated Name' }, 'admin1');
    assert.equal(legacyDoc.contactRevision, 1, 'Editing only name on a legacy +91 record must not falsely trigger phone revocation');
  } finally {
    Customer.findOne = origFindOne;
    Customer.create = origCreate;
    Customer.find = origFind;
    Customer.findById = origFindById;
  }
});
