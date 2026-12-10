import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const JobSheet = require('../src/models/jobSheet.model.js');
const PaymentTransaction = require('../src/models/paymentTransaction.model.js');
const RepairApprovalRequest = require('../src/models/repairApprovalRequest.model.js');
const approvalService = require('../src/services/approval.service.js');
const { hashToken } = require('../src/utils/tokens.js');

test('saveDiagnosisAndEstimate appends immutable versions, computes totals, and supersedes pending approval', async () => {
  const origFindById = JobSheet.findById;
  const origUpdateMany = RepairApprovalRequest.updateMany;
  let superseded = false;

  const doc = {
    _id: 'js1',
    currentEstimateVersion: 1,
    estimates: [{ version: 1, diagnosis: 'Old', proposedRepair: 'Old', lineItems: [], serviceTotal: 500, partsTotal: 0, totalEstimatedAmount: 500 }],
    lifecycleStatus: 'AWAITING_APPROVAL',
    latestApproval: { status: 'PENDING', estimateVersion: 1 },
    save: async () => doc,
  };

  doc.populate = () => ({
    populate: async () => doc,
  });

  JobSheet.findById = () => ({
    select: () => doc,
  });
  RepairApprovalRequest.updateMany = async () => {
    superseded = true;
  };

  try {
    await approvalService.saveDiagnosisAndEstimate(
      'js1',
      {
        diagnosis: 'Bad NVMe + fan',
        proposedRepair: 'Replace SSD and clean fan',
        internalNotes: 'Private cost Rs 1800',
        lineItems: [
          { label: 'SSD 500GB', chargeType: 'SPARE_PART', quantity: 1, unitAmount: 2999.5 },
          { label: 'Service Fee', chargeType: 'SERVICE', quantity: 1, unitAmount: 500.5 },
        ],
      },
      'admin1',
    );

    assert.equal(superseded, true);
    assert.equal(doc.currentEstimateVersion, 2);
    assert.equal(doc.estimates.length, 2);
    assert.equal(doc.estimates[1].partsTotal, 2999.5);
    assert.equal(doc.estimates[1].serviceTotal, 500.5);
    assert.equal(doc.estimates[1].totalEstimatedAmount, 3500);
    assert.equal(doc.latestApproval.status, 'SUPERSEDED');
  } finally {
    JobSheet.findById = origFindById;
    RepairApprovalRequest.updateMany = origUpdateMany;
  }
});

test('createApprovalRequest generates distinct decision-bound token hashes and keeps GET read-only', async () => {
  const origJsFindById = JobSheet.findById;
  const origJsFindOne = JobSheet.findOne;
  const origReqUpdate = RepairApprovalRequest.updateMany;
  const origReqCreate = RepairApprovalRequest.create;
  const origPayFind = PaymentTransaction.find;
  PaymentTransaction.find = () => ({ sort: async () => [] });

  let createdReq = null;
  const doc = {
    _id: 'js1',
    jobNumber: 'SD-JS-2612-1001',
    customer: { _id: 'cust1', name: 'Ravi', contactRevision: 2 },
    device: { deviceType: 'LAPTOP', brand: 'HP' },
    reportedProblem: 'No power',
    receivedAt: new Date(),
    lifecycleStatus: 'DIAGNOSIS',
    currentEstimateVersion: 1,
    estimates: [{ version: 1, diagnosis: 'DC jack', proposedRepair: 'Replace jack', lineItems: [], serviceTotal: 900, partsTotal: 300, totalEstimatedAmount: 1200 }],
    contactRevisionSnapshot: 2,
    access: { tokenHash: hashToken('view-tok'), revokedAt: null, expiresAt: null },
    save: async () => doc,
  };

  JobSheet.findById = () => ({
    select: () => ({
      ...doc,
      populate: () => ({
        ...doc,
        populate: async () => doc,
      }),
    }),
  });
  RepairApprovalRequest.updateMany = async () => {};
  RepairApprovalRequest.create = async (payload) => {
    createdReq = { _id: 'req1', ...payload };
    return createdReq;
  };
  JobSheet.findOne = () => ({
    populate: () => ({
      populate: async () => doc,
    }),
  });

  try {
    const res = await approvalService.createApprovalRequest('js1', 'admin1');
    assert.notEqual(res.approveToken, res.rejectToken);
    assert.equal(createdReq.approveTokenHash, hashToken(res.approveToken));
    assert.equal(createdReq.rejectTokenHash, hashToken(res.rejectToken));
    assert.equal(createdReq.actionable, true);

    const viewDto = await approvalService.getPublicJobSheetByToken('view-tok');
    assert.equal(viewDto.jobNumber, 'SD-JS-2612-1001');
    assert.equal(viewDto.latestApproval.status, 'PENDING');
  } finally {
    JobSheet.findById = origJsFindById;
    JobSheet.findOne = origJsFindOne;
    RepairApprovalRequest.updateMany = origReqUpdate;
    RepairApprovalRequest.create = origReqCreate;
    PaymentTransaction.find = origPayFind;
  }
});

test('confirmApprovalDecision binds query to approveTokenHash vs rejectTokenHash, rejects replays (409), and keeps rejected JobSheet open', async () => {
  const origJsFindOne = JobSheet.findOne;
  const origReqFindUpdate = RepairApprovalRequest.findOneAndUpdate;
  const origJsFindUpdate = JobSheet.findOneAndUpdate;
  const origPayFind = PaymentTransaction.find;
  PaymentTransaction.find = () => ({ sort: async () => [] });

  const queries = [];
  const doc = {
    _id: 'js1',
    jobNumber: 'SD-JS-2612-2002',
    customer: { _id: 'cust1', name: 'Anil', contactRevision: 1 },
    device: { deviceType: 'DESKTOP', brand: 'Dell' },
    reportedProblem: 'Boot loop',
    receivedAt: new Date(),
    currentEstimateVersion: 1,
    estimates: [{ version: 1, diagnosis: 'PSU', proposedRepair: 'Replace PSU', lineItems: [], serviceTotal: 500, partsTotal: 1500, totalEstimatedAmount: 2000 }],
    contactRevisionSnapshot: 1,
    access: { tokenHash: hashToken('view-tok'), revokedAt: null, expiresAt: null },
  };

  JobSheet.findOne = () => ({
    populate: () => ({
      populate: async () => doc,
    }),
  });
  RepairApprovalRequest.findOneAndUpdate = async (query) => {
    queries.push(query);
    if (queries.length === 1) {
      return { _id: 'req1', estimateVersion: 1, estimateTotal: 2000, contactRevision: 1, requestedAt: new Date() };
    }
    return null;
  };
  JobSheet.findOneAndUpdate = () => ({
    populate: () => ({
      populate: async () => ({
        ...doc,
        lifecycleStatus: 'REJECTED',
        latestApproval: { status: 'REJECTED', decision: 'REJECTED', estimateVersion: 1 },
      }),
    }),
  });

  try {
    const out = await approvalService.confirmApprovalDecision('view-tok', {
      decision: 'REJECTED',
      approvalToken: 'reject-tok',
    });
    assert.equal(queries[0].rejectTokenHash, hashToken('reject-tok'));
    assert.equal(queries[0].approveTokenHash, undefined);
    assert.equal(out.publicJobSheet.lifecycleStatus, 'REJECTED');

    await assert.rejects(
      () => approvalService.confirmApprovalDecision('view-tok', { decision: 'APPROVED', approvalToken: 'reject-tok' }),
      { status: 409 },
    );
    assert.equal(queries[1].approveTokenHash, hashToken('reject-tok'));
  } finally {
    JobSheet.findOne = origJsFindOne;
    RepairApprovalRequest.findOneAndUpdate = origReqFindUpdate;
    JobSheet.findOneAndUpdate = origJsFindUpdate;
    PaymentTransaction.find = origPayFind;
  }
});

test('getPublicJobSheetByToken enforces 90-day post-closure expiry with 410', async () => {
  const origFindOne = JobSheet.findOne;
  const expiredDate = new Date(Date.now() - 1000);
  JobSheet.findOne = () => ({
    populate: () => ({
      populate: async () => ({
        _id: 'js1',
        access: { tokenHash: hashToken('old-tok'), revokedAt: null, expiresAt: expiredDate },
      }),
    }),
  });
  try {
    await assert.rejects(() => approvalService.getPublicJobSheetByToken('old-tok'), { status: 410 });
  } finally {
    JobSheet.findOne = origFindOne;
  }
});
