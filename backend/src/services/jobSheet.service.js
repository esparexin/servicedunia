const Customer = require('../models/customer.model');
const Device = require('../models/device.model');
const JobSheet = require('../models/jobSheet.model');
const PaymentTransaction = require('../models/paymentTransaction.model');
const RepairApprovalRequest = require('../models/repairApprovalRequest.model');
const { getOperationsConfig } = require('../config/operations');
const { JOB_SHEET_STATUS, APPROVAL_STATUS } = require('../constants');
const { nextDocumentNumber } = require('./sequence.service');
const { generateSecureToken, hashToken } = require('../utils/tokens');

function buildCustomerAccessUrl(rawToken) {
  const { publicOrigin } = getOperationsConfig();
  return `${publicOrigin}/jobsheet/${rawToken}`;
}

async function generateUniqueJobNumber() {
  const { jobSheetPrefix } = getOperationsConfig();
  return await nextDocumentNumber('JOB_SHEET', jobSheetPrefix);
}

function toPublicPaymentDto(tx) {
  const obj = typeof tx.toObject === 'function' ? tx.toObject() : tx;
  return {
    _id: String(obj._id),
    receiptNumber: obj.receiptNumber,
    kind: obj.kind,
    method: obj.method,
    amount: obj.amount,
    signedAmount: obj.signedAmount,
    status: obj.status,
    referenceNumber: obj.referenceNumber || '',
    notes: obj.notes || '',
    recordedAt: obj.recordedAt,
  };
}

function toPublicJobSheetDto(doc, payments = []) {
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  const currentEstimate =
    Array.isArray(obj.estimates) && obj.currentEstimateVersion > 0
      ? obj.estimates.find((e) => e.version === obj.currentEstimateVersion) || null
      : null;

  return {
    jobNumber: obj.jobNumber,
    parentJobNumber: obj.parentJobSheet?.jobNumber || undefined,
    customerName: obj.customer?.name || 'Valued Customer',
    device: {
      deviceType: obj.device?.deviceType || 'OTHER',
      brand: obj.device?.brand || '',
      model: obj.device?.model || '',
      serialOrImei: obj.device?.serialOrImei || '',
    },
    reportedProblem: obj.reportedProblem,
    physicalCondition: obj.physicalCondition || '',
    receivedAccessories: obj.receivedAccessories || '',
    receivedAt: obj.receivedAt,
    lifecycleStatus: obj.lifecycleStatus,
    currentEstimate,
    latestApproval: obj.latestApproval || { status: APPROVAL_STATUS.NOT_REQUESTED },
    testingSummary: obj.testingSummary || '',
    deliveredAt: obj.deliveredAt || undefined,
    returnedWithoutRepairAt: obj.returnedWithoutRepairAt || undefined,
    closedAt: obj.closedAt || undefined,
    bill: obj.bill
      ? {
          billNumber: obj.bill.billNumber,
          nonGstNotice: obj.bill.nonGstNotice,
          status: obj.bill.status,
          estimateVersion: obj.bill.estimateVersion,
          lineItems: obj.bill.lineItems || [],
          subtotal: obj.bill.subtotal,
          discountAmount: obj.bill.discountAmount || 0,
          totalAmount: obj.bill.totalAmount,
          notes: obj.bill.notes || '',
          finalizedAt: obj.bill.finalizedAt,
        }
      : null,
    paymentSummary: obj.paymentSummary || {
      totalPaid: 0,
      totalAdvance: 0,
      totalRefunded: 0,
      balanceDue: 0,
      refundableCredit: 0,
    },
    payments: Array.isArray(payments) ? payments.map(toPublicPaymentDto) : [],
    warranty: obj.warranty?.applicable ? obj.warranty : null,
  };
}

async function listJobSheets(query = {}) {
  const filter = {};
  if (typeof query.status === 'string' && Object.values(JOB_SHEET_STATUS).includes(query.status)) {
    filter.lifecycleStatus = query.status;
  }
  if (typeof query.customerId === 'string' && /^[0-9a-fA-F]{24}$/.test(query.customerId)) {
    filter.customer = query.customerId;
  }
  if (typeof query.q === 'string' && query.q.trim()) {
    const rx = new RegExp(query.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ jobNumber: rx }, { reportedProblem: rx }];
  }

  return await JobSheet.find(filter)
    .populate('customer', 'name phone email contactRevision')
    .populate('device', 'deviceType brand model serialOrImei')
    .sort({ createdAt: -1 })
    .limit(100);
}

async function getAdminJobSheetById(id) {
  const jobSheet = await JobSheet.findById(id)
    .select('+staffNotes +internalNotes +expenses')
    .populate('customer', 'name phone email contactRevision emailConfirmedAt createdAt')
    .populate('device', 'deviceType brand model serialOrImei notes createdAt');
  if (!jobSheet) throw Object.assign(new Error('Job Sheet not found'), { status: 404 });
  if (jobSheet.parentJobSheet && typeof jobSheet.populate === 'function') {
    await jobSheet.populate('parentJobSheet', 'jobNumber');
  }
  return jobSheet;
}

async function createJobSheet(data, adminId) {
  const [customer, device] = await Promise.all([
    Customer.findById(data.customerId),
    Device.findById(data.deviceId),
  ]);
  if (!customer) throw Object.assign(new Error('Customer not found'), { status: 404 });
  if (!device) throw Object.assign(new Error('Device not found'), { status: 404 });
  if (String(device.customer) !== String(customer._id)) {
    throw Object.assign(new Error('Selected device does not belong to this customer'), { status: 400 });
  }

  const jobNumber = await generateUniqueJobNumber();
  const rawToken = generateSecureToken();
  const tokenHash = hashToken(rawToken);

  const created = await JobSheet.create({
    jobNumber,
    customer: customer._id,
    device: device._id,
    reportedProblem: data.reportedProblem,
    physicalCondition: data.physicalCondition || '',
    receivedAccessories: data.receivedAccessories || '',
    staffNotes: data.staffNotes || '',
    receivedAt: data.receivedAt ? new Date(data.receivedAt) : new Date(),
    lifecycleStatus: JOB_SHEET_STATUS.RECEIVED,
    contactRevisionSnapshot: customer.contactRevision || 1,
    access: {
      tokenHash,
      tokenVersion: 1,
      issuedAt: new Date(),
      expiresAt: null,
      revokedAt: null,
    },
    createdBy: adminId,
  });

  const populated = await getAdminJobSheetById(created._id);
  return {
    jobSheet: populated,
    customerAccessUrl: buildCustomerAccessUrl(rawToken),
    rawViewToken: rawToken,
  };
}

async function reissueAccessLink(id) {
  const jobSheet = await JobSheet.findById(id);
  if (!jobSheet) throw Object.assign(new Error('Job Sheet not found'), { status: 404 });

  const rawToken = generateSecureToken();
  const { postClosureAccessDays } = getOperationsConfig();
  const expiresAt = jobSheet.closedAt
    ? new Date(jobSheet.closedAt.getTime() + postClosureAccessDays * 24 * 60 * 60 * 1000)
    : null;

  jobSheet.access = {
    tokenHash: hashToken(rawToken),
    tokenVersion: (jobSheet.access?.tokenVersion || 1) + 1,
    issuedAt: new Date(),
    expiresAt,
    revokedAt: null,
  };
  await jobSheet.save();

  return {
    jobSheet: await getAdminJobSheetById(jobSheet._id),
    customerAccessUrl: buildCustomerAccessUrl(rawToken),
    rawViewToken: rawToken,
  };
}

async function resolveActiveJobSheetByViewToken(rawViewToken) {
  const tokenHash = hashToken(rawViewToken);
  let jobSheet = await JobSheet.findOne({ 'access.tokenHash': tokenHash })
    .populate('customer', 'name contactRevision')
    .populate('device', 'deviceType brand model serialOrImei');

  let matchedViaApprovalView = null;
  if (!jobSheet) {
    matchedViaApprovalView = await RepairApprovalRequest.findOne({ viewTokenHash: tokenHash });
    if (matchedViaApprovalView) {
      jobSheet = await JobSheet.findById(matchedViaApprovalView.jobSheet)
        .populate('customer', 'name contactRevision')
        .populate('device', 'deviceType brand model serialOrImei');
    }
  }

  if (!jobSheet) {
    throw Object.assign(new Error('Job Sheet link is invalid'), { status: 404 });
  }
  if (jobSheet.parentJobSheet && typeof jobSheet.populate === 'function') {
    await jobSheet.populate('parentJobSheet', 'jobNumber');
  }
  if (
    jobSheet.access?.revokedAt ||
    (matchedViaApprovalView && matchedViaApprovalView.accessTokenVersion !== (jobSheet.access?.tokenVersion || 1))
  ) {
    throw Object.assign(new Error('This Job Sheet link has been revoked. Contact ServiceDunia for a new link.'), { status: 410 });
  }
  if (jobSheet.access?.expiresAt && new Date(jobSheet.access.expiresAt) <= new Date()) {
    throw Object.assign(new Error('This Job Sheet link expired 90 days after closure. Contact ServiceDunia for assistance.'), { status: 410 });
  }
  return jobSheet;
}

async function getPublicJobSheetByToken(rawViewToken) {
  const jobSheet = await resolveActiveJobSheetByViewToken(rawViewToken);
  const payments = await PaymentTransaction.find({ jobSheet: jobSheet._id }).sort({ recordedAt: -1 });
  const dto = toPublicJobSheetDto(jobSheet, payments);
  if (
    dto.latestApproval?.status === APPROVAL_STATUS.PENDING &&
    dto.latestApproval?.expiresAt &&
    new Date(dto.latestApproval.expiresAt) <= new Date()
  ) {
    dto.latestApproval.status = APPROVAL_STATUS.EXPIRED;
  }
  return dto;
}

module.exports = {
  buildCustomerAccessUrl,
  toPublicJobSheetDto,
  listJobSheets,
  getAdminJobSheetById,
  createJobSheet,
  reissueAccessLink,
  resolveActiveJobSheetByViewToken,
  getPublicJobSheetByToken,
};
