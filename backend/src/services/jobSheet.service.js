const Customer = require('../models/customer.model');
const Device = require('../models/device.model');
const JobSheet = require('../models/jobSheet.model');
const PaymentTransaction = require('../models/paymentTransaction.model');
const RepairApprovalRequest = require('../models/repairApprovalRequest.model');
const { getOperationsConfig } = require('../config/operations');
const { JOB_SHEET_STATUS, APPROVAL_STATUS, FULFILLMENT_MODES } = require('../constants');
const { nextDocumentNumber } = require('./sequence.service');
const { toPublicJobSheetDto } = require('./jobSheetDto');
const { generateSecureToken, hashToken } = require('../utils/tokens');
const { escapeRegex, paginateModel } = require('../utils/pagination');

function buildCustomerAccessUrl(rawToken) {
  const { publicOrigin } = getOperationsConfig();
  return `${publicOrigin}/jobsheet/${rawToken}`;
}

async function generateUniqueJobNumber() {
  const { jobSheetPrefix } = getOperationsConfig();
  return await nextDocumentNumber('JOB_SHEET', jobSheetPrefix);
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
    const rx = new RegExp(escapeRegex(query.q.trim()), 'i');
    const matchedCustomers = await Customer.find({ $or: [{ name: rx }, { phone: rx }] }).select('_id').limit(50);
    const custIds = matchedCustomers.map((c) => c._id);
    filter.$or = [
      { jobNumber: rx },
      { reportedProblem: rx },
      ...(custIds.length > 0 ? [{ customer: { $in: custIds } }] : []),
    ];
  }

  return await paginateModel(JobSheet, {
    filter,
    query,
    populate: [
      { path: 'customer', select: 'name phone email contactRevision emailConfirmedAt createdAt' },
      { path: 'device', select: 'deviceType brand model serialOrImei notes createdAt' },
    ],
    allowedSortFields: ['createdAt', 'receivedAt', 'jobNumber', 'lifecycleStatus'],
  });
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
    parentJobSheet: data.parentJobSheetId || null,
    customer: customer._id,
    device: device._id,
    fulfillmentMode: data.fulfillmentMode || FULFILLMENT_MODES.WALK_IN,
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
