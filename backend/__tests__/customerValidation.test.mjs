import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const {
  createCustomerSchema,
  updateCustomerSchema,
  ERROR_CODES,
  INDIAN_MOBILE_MESSAGES,
} = require('@servicedunia/contracts');
const validate = require('../src/middlewares/validate.middleware.js');
const Customer = require('../src/models/customer.model.js');
const customerService = require('../src/services/customer.service.js');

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
