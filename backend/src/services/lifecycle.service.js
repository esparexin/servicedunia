const JobSheet = require('../models/jobSheet.model');
const PaymentTransaction = require('../models/paymentTransaction.model');
const { runInTransaction } = require('../config/db');
const { getOperationsConfig } = require('../config/operations');
const { APPROVAL_STATUS, JOB_SHEET_STATUS, NOTIFICATION_TEMPLATES } = require('../constants');
const { createJobSheet, getAdminJobSheetById } = require('./jobSheet.service');
const { computePaymentSummary } = require('./ledger.service');
const notificationService = require('./notification.service');

const PAID_REPAIR_STATES = new Set([
  JOB_SHEET_STATUS.IN_REPAIR,
  JOB_SHEET_STATUS.TESTING,
  JOB_SHEET_STATUS.COMPLETED,
  JOB_SHEET_STATUS.READY_FOR_DELIVERY,
]);

async function updateLifecycleStatus(jobSheetId, { lifecycleStatus, testingSummary }) {
  const jobSheet = await JobSheet.findById(jobSheetId)
    .populate('customer', 'name email phone')
    .populate('device', 'deviceType brand model serialOrImei');

  if (!jobSheet) throw Object.assign(new Error('Job Sheet not found'), { status: 404 });
  if (jobSheet.closedAt || jobSheet.lifecycleStatus === JOB_SHEET_STATUS.CLOSED) {
    throw Object.assign(new Error('Closed Job Sheet lifecycle cannot be modified'), { status: 409 });
  }

  if (PAID_REPAIR_STATES.has(lifecycleStatus)) {
    const approved =
      jobSheet.latestApproval?.status === APPROVAL_STATUS.APPROVED &&
      jobSheet.latestApproval?.estimateVersion === jobSheet.currentEstimateVersion;
    if (!approved) {
      throw Object.assign(
        new Error('Customer approval for the current estimate version is required before proceeding with repair'),
        { status: 409 },
      );
    }
  }

  jobSheet.lifecycleStatus = lifecycleStatus;
  if (typeof testingSummary === 'string') {
    jobSheet.testingSummary = testingSummary;
  }
  await jobSheet.save();

  if (lifecycleStatus === JOB_SHEET_STATUS.COMPLETED && jobSheet.customer) {
    await notificationService.dispatchNotification({
      jobSheet,
      customer: jobSheet.customer,
      templateKey: NOTIFICATION_TEMPLATES.REPAIR_COMPLETED,
    });
  }

  return await getAdminJobSheetById(jobSheet._id);
}

async function returnDeviceWithoutRepair(jobSheetId, { reason, closeImmediately }) {
  const jobSheet = await JobSheet.findById(jobSheetId);
  if (!jobSheet) throw Object.assign(new Error('Job Sheet not found'), { status: 404 });
  if (jobSheet.closedAt || jobSheet.lifecycleStatus === JOB_SHEET_STATUS.CLOSED) {
    throw Object.assign(new Error('Job Sheet is already closed'), { status: 409 });
  }

  const now = new Date();
  jobSheet.returnedWithoutRepairAt = now;
  jobSheet.returnReason = reason;
  jobSheet.lifecycleStatus = closeImmediately ? JOB_SHEET_STATUS.CLOSED : JOB_SHEET_STATUS.RETURNED_WITHOUT_REPAIR;

  if (closeImmediately) {
    const { postClosureAccessDays } = getOperationsConfig();
    jobSheet.closedAt = now;
    jobSheet.access.expiresAt = new Date(now.getTime() + postClosureAccessDays * 24 * 60 * 60 * 1000);
  }

  await jobSheet.save();
  return await getAdminJobSheetById(jobSheet._id);
}

async function saveWarranty(jobSheetId, input) {
  const jobSheet = await JobSheet.findById(jobSheetId);
  if (!jobSheet) throw Object.assign(new Error('Job Sheet not found'), { status: 404 });
  if (jobSheet.closedAt || jobSheet.lifecycleStatus === JOB_SHEET_STATUS.CLOSED) {
    throw Object.assign(new Error('Closed Job Sheet warranty cannot be modified'), { status: 409 });
  }

  if (!input.applicable) {
    jobSheet.warranty = {
      applicable: false,
      durationDays: 0,
      startsAt: null,
      expiresAt: null,
      coveredScope: '',
      terms: '',
      exclusions: '',
    };
  } else {
    const durationDays = Number(input.durationDays) || 0;
    if (durationDays <= 0) {
      throw Object.assign(new Error('Warranty durationDays must be greater than 0 when warranty is applicable'), { status: 400 });
    }
    const startsAt = input.startsAt ? new Date(input.startsAt) : (jobSheet.deliveredAt || new Date());
    const expiresAt = new Date(startsAt.getTime() + durationDays * 24 * 60 * 60 * 1000);
    jobSheet.warranty = {
      applicable: true,
      durationDays,
      startsAt,
      expiresAt,
      coveredScope: input.coveredScope || '',
      terms: input.terms || '',
      exclusions: input.exclusions || '',
    };
  }

  await jobSheet.save();
  return await getAdminJobSheetById(jobSheet._id);
}

async function deliverAndCloseJobSheet(jobSheetId, input = {}) {
  const jobSheet = await runInTransaction(async (session) => {
    const baseQuery = JobSheet.findById(jobSheetId);
    const scopedQuery = session && typeof baseQuery?.session === 'function' ? baseQuery.session(session) : baseQuery;
    const found = await scopedQuery
      .populate('customer', 'name email phone')
      .populate('device', 'deviceType brand model serialOrImei');
    if (!found) throw Object.assign(new Error('Job Sheet not found'), { status: 404 });
    if (found.closedAt || found.lifecycleStatus === JOB_SHEET_STATUS.CLOSED) {
      throw Object.assign(new Error('Job Sheet is already closed'), { status: 409 });
    }

    if (found.latestApproval?.status === APPROVAL_STATUS.APPROVED && !found.bill) {
      throw Object.assign(new Error('Finalize the Non-GST customer bill before device delivery'), { status: 409 });
    }
    if (
      found.latestApproval?.status === APPROVAL_STATUS.APPROVED &&
      ![JOB_SHEET_STATUS.COMPLETED, JOB_SHEET_STATUS.READY_FOR_DELIVERY, JOB_SHEET_STATUS.DELIVERED].includes(
        found.lifecycleStatus,
      )
    ) {
      throw Object.assign(
        new Error('Complete or mark the repaired device Ready for Delivery before customer delivery'),
        { status: 409 },
      );
    }

    const payQuery = PaymentTransaction.find({ jobSheet: found._id });
    const payments = await (session && typeof payQuery?.session === 'function' ? payQuery.session(session) : payQuery);
    const summary = computePaymentSummary(found.bill, payments);
    found.paymentSummary = summary;
    if (summary.balanceDue > 0) {
      throw Object.assign(
        new Error(`Device delivery blocked: outstanding balance of ₹${summary.balanceDue.toFixed(2)} must be settled first`),
        { status: 409 },
      );
    }

    const now = new Date();
    found.deliveredAt = found.deliveredAt || now;
    if (input.receivedByName) found.deliveredToName = input.receivedByName;
    if (input.deliveryNotes) found.deliveryNotes = input.deliveryNotes;

    if (found.warranty?.applicable && found.warranty.durationDays > 0 && !found.warranty.startsAt) {
      found.warranty.startsAt = found.deliveredAt;
      found.warranty.expiresAt = new Date(
        found.deliveredAt.getTime() + found.warranty.durationDays * 24 * 60 * 60 * 1000,
      );
    }

    const shouldClose = input.closeJobSheet !== false;
    if (shouldClose) {
      const { postClosureAccessDays } = getOperationsConfig();
      found.lifecycleStatus = JOB_SHEET_STATUS.CLOSED;
      found.closedAt = now;
      found.access.expiresAt = new Date(now.getTime() + postClosureAccessDays * 24 * 60 * 60 * 1000);
    } else {
      found.lifecycleStatus = JOB_SHEET_STATUS.DELIVERED;
    }

    await found.save(session ? { session } : undefined);
    return found;
  });

  if (jobSheet.customer) {
    await notificationService.dispatchNotification({
      jobSheet,
      customer: jobSheet.customer,
      templateKey: NOTIFICATION_TEMPLATES.DEVICE_DELIVERED,
    });
  }

  return await getAdminJobSheetById(jobSheet._id);
}

async function createRepeatJobSheet(parentJobSheetId, input, adminId) {
  const parent = await JobSheet.findById(parentJobSheetId);
  if (!parent) throw Object.assign(new Error('Original Job Sheet not found'), { status: 404 });

  return await createJobSheet(
    {
      customerId: String(parent.customer),
      deviceId: String(parent.device),
      parentJobSheetId: parent._id,
      reportedProblem: input.reportedProblem,
      physicalCondition: input.physicalCondition || '',
      receivedAccessories: input.receivedAccessories || '',
      staffNotes: input.staffNotes || `Warranty / repeat repair linked to ${parent.jobNumber}`,
    },
    adminId,
  );
}

module.exports = {
  updateLifecycleStatus,
  returnDeviceWithoutRepair,
  saveWarranty,
  deliverAndCloseJobSheet,
  createRepeatJobSheet,
};
