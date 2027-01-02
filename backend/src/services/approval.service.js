const JobSheet = require('../models/jobSheet.model');
const RepairApprovalRequest = require('../models/repairApprovalRequest.model');
const { createInSession, runInTransaction, withSession } = require('../config/db');
const { getOperationsConfig } = require('../config/operations');
const {
  APPROVAL_DECISIONS,
  APPROVAL_STATUS,
  AUTHORIZATION_METHODS,
  JOB_SHEET_STATUS,
  NOTIFICATION_CHANNELS,
} = require('../constants');
const {
  getAdminJobSheetById,
  getPublicJobSheetByToken,
  resolveActiveJobSheetByViewToken,
  toPublicJobSheetDto,
} = require('./jobSheet.service');
const { generateSecureToken, hashToken } = require('../utils/tokens');

function roundCurrency(amount) {
  return Math.round(Number(amount || 0) * 100) / 100;
}

async function supersedePendingRequests(jobSheetId, reason, session = null) {
  await RepairApprovalRequest.updateMany(
    { jobSheet: jobSheetId, actionable: true, status: APPROVAL_STATUS.PENDING },
    {
      $set: { status: APPROVAL_STATUS.SUPERSEDED, actionable: false, supersededReason: reason },
      $unset: { approveTokenHash: '', rejectTokenHash: '' },
    },
    session ? { session } : undefined,
  );
}

async function saveDiagnosisAndEstimate(jobSheetId, data, adminId) {
  await runInTransaction(async (session) => {
    const jobSheet = await withSession(JobSheet.findById(jobSheetId), session).select('+staffNotes +internalNotes');
    if (!jobSheet) throw Object.assign(new Error('Job Sheet not found'), { status: 404 });
    if (jobSheet.closedAt || jobSheet.lifecycleStatus === JOB_SHEET_STATUS.CLOSED) {
      throw Object.assign(new Error('Cannot revise estimate for a closed Job Sheet'), { status: 409 });
    }

    let serviceTotal = 0;
    let partsTotal = 0;
    const lineItems = data.lineItems.map((item) => {
      const lineTotal = roundCurrency(item.quantity * item.unitAmount);
      if (item.chargeType === 'SERVICE') serviceTotal = roundCurrency(serviceTotal + lineTotal);
      else partsTotal = roundCurrency(partsTotal + lineTotal);
      return {
        label: item.label,
        chargeType: item.chargeType,
        quantity: item.quantity,
        unitAmount: roundCurrency(item.unitAmount),
        lineTotal,
      };
    });

    const nextVersion = (jobSheet.currentEstimateVersion || 0) + 1;
    jobSheet.estimates.push({
      version: nextVersion,
      diagnosis: data.diagnosis,
      proposedRepair: data.proposedRepair,
      lineItems,
      serviceTotal,
      partsTotal,
      totalEstimatedAmount: roundCurrency(serviceTotal + partsTotal),
      createdBy: adminId,
      createdAt: new Date(),
    });
    jobSheet.currentEstimateVersion = nextVersion;
    if (typeof data.internalNotes === 'string') jobSheet.internalNotes = data.internalNotes;
    if (jobSheet.lifecycleStatus === JOB_SHEET_STATUS.RECEIVED || jobSheet.lifecycleStatus === JOB_SHEET_STATUS.REJECTED) {
      jobSheet.lifecycleStatus = JOB_SHEET_STATUS.DIAGNOSIS;
    }
    if (jobSheet.latestApproval?.status === APPROVAL_STATUS.PENDING) {
      await supersedePendingRequests(jobSheet._id, `Estimate revised to v${nextVersion}`, session);
      jobSheet.latestApproval = { ...jobSheet.latestApproval, status: APPROVAL_STATUS.SUPERSEDED };
    }
    await jobSheet.save(session ? { session } : undefined);
  });
  return await getAdminJobSheetById(jobSheetId);
}

async function createApprovalRequest(jobSheetId, adminId, { isResend = false } = {}) {
  const { approvalRequestTtlHours, publicOrigin } = getOperationsConfig();
  const approveToken = generateSecureToken();
  const rejectToken = generateSecureToken();
  const viewLinkToken = generateSecureToken();

  const approvalRequest = await runInTransaction(async (session) => {
    const jobSheet = await withSession(JobSheet.findById(jobSheetId), session)
      .select('+staffNotes +internalNotes')
      .populate('customer', 'contactRevision')
      .populate('device', 'deviceType');
    if (!jobSheet) throw Object.assign(new Error('Job Sheet not found'), { status: 404 });
    if (jobSheet.closedAt || jobSheet.lifecycleStatus === JOB_SHEET_STATUS.CLOSED) {
      throw Object.assign(new Error('Closed Job Sheet cannot issue approval requests'), { status: 409 });
    }
    const currentEstimate = jobSheet.estimates.find((e) => e.version === jobSheet.currentEstimateVersion);
    if (!currentEstimate) {
      throw Object.assign(new Error('Save diagnosis and itemized estimate before requesting approval'), { status: 400 });
    }

    await supersedePendingRequests(
      jobSheet._id,
      isResend ? 'Superseded by fresh approval resend' : 'Superseded by new approval request',
      session,
    );

    const now = new Date();
    const expiresAt = new Date(now.getTime() + approvalRequestTtlHours * 60 * 60 * 1000);
    const contactRevision = jobSheet.customer?.contactRevision || jobSheet.contactRevisionSnapshot || 1;
    const reqPayload = {
      jobSheet: jobSheet._id,
      customer: jobSheet.customer._id,
      estimateVersion: currentEstimate.version,
      estimateTotal: currentEstimate.totalEstimatedAmount,
      contactRevision,
      status: APPROVAL_STATUS.PENDING,
      actionable: true,
      approveTokenHash: hashToken(approveToken),
      rejectTokenHash: hashToken(rejectToken),
      viewTokenHash: hashToken(viewLinkToken),
      accessTokenVersion: jobSheet.access?.tokenVersion || 1,
      expiresAt,
      channel: NOTIFICATION_CHANNELS.EMAIL,
      requestedBy: adminId,
      requestedAt: now,
    };
    const request = await createInSession(RepairApprovalRequest, reqPayload, session);

    jobSheet.contactRevisionSnapshot = contactRevision;
    jobSheet.lifecycleStatus = JOB_SHEET_STATUS.AWAITING_APPROVAL;
    jobSheet.latestApproval = {
      requestId: request._id,
      status: APPROVAL_STATUS.PENDING,
      estimateVersion: currentEstimate.version,
      approvedAmount: undefined,
      decision: undefined,
      requestedAt: now,
      expiresAt,
    };
    await jobSheet.save(session ? { session } : undefined);
    return request;
  });

  return {
    jobSheet: await getAdminJobSheetById(jobSheetId),
    approvalRequest,
    approveToken,
    rejectToken,
    viewLinkToken,
    publicOrigin,
  };
}

async function confirmApprovalDecision(rawViewToken, { decision, approvalToken }) {
  const jobSheet = await resolveActiveJobSheetByViewToken(rawViewToken);
  const submittedHash = hashToken(approvalToken);
  const now = new Date();
  const customerContactRevision = jobSheet.customer?.contactRevision || jobSheet.contactRevisionSnapshot;
  const tokenField = decision === APPROVAL_DECISIONS.APPROVED ? 'approveTokenHash' : 'rejectTokenHash';

  const { consumed, updatedJobSheet } = await runInTransaction(async (session) => {
    const reqOpts = session ? { new: true, session } : { new: true };
    const foundConsumed = await RepairApprovalRequest.findOneAndUpdate(
      {
        jobSheet: jobSheet._id,
        status: APPROVAL_STATUS.PENDING,
        actionable: true,
        expiresAt: { $gt: now },
        estimateVersion: jobSheet.currentEstimateVersion,
        contactRevision: customerContactRevision,
        [tokenField]: submittedHash,
      },
      {
        $set: {
          status: decision,
          actionable: false,
          decision,
          authorizationMethod: AUTHORIZATION_METHODS.EMAIL_LINK_CONFIRMATION,
          channel: NOTIFICATION_CHANNELS.EMAIL,
          decidedAt: now,
        },
        $unset: { approveTokenHash: '', rejectTokenHash: '' },
      },
      reqOpts,
    );

    if (!foundConsumed) {
      throw Object.assign(new Error('Approval request is expired, superseded, invalid for this action, or already completed.'), { status: 409 });
    }

    const nextLifecycle = decision === APPROVAL_DECISIONS.APPROVED ? JOB_SHEET_STATUS.APPROVED : JOB_SHEET_STATUS.REJECTED;
    const updated = await JobSheet.findOneAndUpdate(
      {
        _id: jobSheet._id,
        currentEstimateVersion: foundConsumed.estimateVersion,
        contactRevisionSnapshot: foundConsumed.contactRevision,
      },
      {
        $set: {
          lifecycleStatus: nextLifecycle,
          latestApproval: {
            requestId: foundConsumed._id,
            status: decision,
            estimateVersion: foundConsumed.estimateVersion,
            approvedAmount: decision === APPROVAL_DECISIONS.APPROVED ? foundConsumed.estimateTotal : undefined,
            decision,
            authorizationMethod: AUTHORIZATION_METHODS.EMAIL_LINK_CONFIRMATION,
            channel: NOTIFICATION_CHANNELS.EMAIL,
            requestedAt: foundConsumed.requestedAt,
            decidedAt: now,
            expiresAt: foundConsumed.expiresAt,
          },
        },
      },
      reqOpts,
    )
      .populate('customer', 'name contactRevision')
      .populate('device', 'deviceType brand model serialOrImei');

    if (!updated) {
      throw Object.assign(new Error('Concurrent estimate or contact update invalidated this approval'), { status: 409 });
    }
    return { consumed: foundConsumed, updatedJobSheet: updated };
  });

  return { publicJobSheet: toPublicJobSheetDto(updatedJobSheet), approvalRequest: consumed, jobSheet: updatedJobSheet };
}

async function listApprovalHistory(jobSheetId) {
  return await RepairApprovalRequest.find({ jobSheet: jobSheetId }).select('-approveTokenHash -rejectTokenHash -viewTokenHash').sort({ requestedAt: -1 });
}

module.exports = {
  saveDiagnosisAndEstimate,
  createApprovalRequest,
  getPublicJobSheetByToken,
  confirmApprovalDecision,
  listApprovalHistory,
};
