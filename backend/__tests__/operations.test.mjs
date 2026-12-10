import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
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
