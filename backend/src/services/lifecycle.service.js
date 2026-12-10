const JobSheet = require('../models/jobSheet.model');
const { getOperationsConfig } = require('../config/operations');
const { APPROVAL_STATUS, JOB_SHEET_STATUS, NOTIFICATION_TEMPLATES } = require('../constants');
const { getAdminJobSheetById } = require('./jobSheet.service');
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

module.exports = {
  updateLifecycleStatus,
  returnDeviceWithoutRepair,
};
