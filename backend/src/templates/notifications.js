const { BUSINESS_SETTINGS, NOTIFICATION_TEMPLATES } = require('@servicedunia/contracts');

function formatDeviceLabel(device) {
  if (!device) return 'Device';
  return [device.brand, device.model, device.deviceType ? `(${device.deviceType})` : ''].filter(Boolean).join(' ');
}

/**
 * Build sanitized, customer-safe MSG91 email template variables.
 * Never includes staffNotes, internalNotes, purchase costs, or secret hashes.
 */
function buildTemplateVariables({
  templateKey,
  jobSheet,
  customer,
  viewUrl,
  approveUrl,
  rejectUrl,
}) {
  const currentEst =
    Array.isArray(jobSheet.estimates) && jobSheet.currentEstimateVersion > 0
      ? jobSheet.estimates.find((e) => e.version === jobSheet.currentEstimateVersion)
      : null;

  const base = {
    company_name: BUSINESS_SETTINGS.brandName,
    support_phone: BUSINESS_SETTINGS.phoneDisplay,
    support_email: BUSINESS_SETTINGS.email,
    customer_name: customer?.name || 'Valued Customer',
    job_number: jobSheet.jobNumber,
    device_name: formatDeviceLabel(jobSheet.device),
    reported_problem: jobSheet.reportedProblem || '',
    lifecycle_status: jobSheet.lifecycleStatus,
  };

  if (templateKey === NOTIFICATION_TEMPLATES.JOB_SHEET_CONFIRMATION) {
    return { ...base, jobsheet_url: viewUrl || '' };
  }

  if (
    templateKey === NOTIFICATION_TEMPLATES.REPAIR_APPROVAL_REQUEST ||
    templateKey === NOTIFICATION_TEMPLATES.REVISED_ESTIMATE_REQUEST
  ) {
    return {
      ...base,
      estimate_version: String(currentEst?.version || 1),
      diagnosis: currentEst?.diagnosis || '',
      proposed_repair: currentEst?.proposedRepair || '',
      total_amount: currentEst ? `INR ${currentEst.totalEstimatedAmount.toFixed(2)}` : '',
      jobsheet_url: viewUrl || '',
      approve_url: approveUrl || '',
      reject_url: rejectUrl || '',
    };
  }

  if (
    templateKey === NOTIFICATION_TEMPLATES.APPROVAL_CONFIRMATION ||
    templateKey === NOTIFICATION_TEMPLATES.REJECTION_CONFIRMATION
  ) {
    return {
      ...base,
      estimate_version: String(jobSheet.latestApproval?.estimateVersion || currentEst?.version || 1),
      total_amount: currentEst ? `INR ${currentEst.totalEstimatedAmount.toFixed(2)}` : '',
      decision: jobSheet.latestApproval?.decision || '',
      decided_at: jobSheet.latestApproval?.decidedAt
        ? new Date(jobSheet.latestApproval.decidedAt).toISOString()
        : new Date().toISOString(),
    };
  }

  return base;
}

module.exports = { buildTemplateVariables };
