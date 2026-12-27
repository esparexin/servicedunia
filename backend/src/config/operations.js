const {
  BUSINESS_SETTINGS,
  DOCUMENT_PREFIXES,
  NOTIFICATION_TEMPLATES,
  normalizeConfiguredSiteUrl,
} = require('@servicedunia/contracts');

function positiveInt(raw, fallback) {
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
}

function getOperationsConfig() {
  return {
    publicOrigin: normalizeConfiguredSiteUrl(process.env.PUBLIC_APP_ORIGIN, BUSINESS_SETTINGS.domain),
    jobSheetPrefix: (process.env.JOB_SHEET_NUMBER_PREFIX || DOCUMENT_PREFIXES.JOB_SHEET).trim().toUpperCase(),
    billPrefix: (process.env.BILL_NUMBER_PREFIX || DOCUMENT_PREFIXES.BILL).trim().toUpperCase(),
    receiptPrefix: (process.env.RECEIPT_NUMBER_PREFIX || DOCUMENT_PREFIXES.RECEIPT).trim().toUpperCase(),
    approvalRequestTtlHours: positiveInt(process.env.APPROVAL_REQUEST_TTL_HOURS, 72),
    postClosureAccessDays: positiveInt(process.env.JOB_SHEET_POST_CLOSE_DAYS, 90),
    whatsappEnabled: process.env.WHATSAPP_NOTIFICATIONS_ENABLED === 'true',
    smsEnabled: false,
  };
}

function getMsg91Config() {
  const authKey = (process.env.MSG91_AUTH_KEY || '').trim();
  const domain = (process.env.MSG91_EMAIL_DOMAIN || '').trim();
  const fromEmail = (process.env.MSG91_EMAIL_FROM_ADDRESS || '').trim();
  const fromName = (process.env.MSG91_EMAIL_FROM_NAME || BUSINESS_SETTINGS.brandName).trim();

  const templateIds = {
    [NOTIFICATION_TEMPLATES.JOB_SHEET_CONFIRMATION]: (process.env.MSG91_TPL_JOBSHEET_CONFIRM || '').trim(),
    [NOTIFICATION_TEMPLATES.REPAIR_APPROVAL_REQUEST]: (process.env.MSG91_TPL_APPROVAL_REQUEST || '').trim(),
    [NOTIFICATION_TEMPLATES.APPROVAL_CONFIRMATION]: (process.env.MSG91_TPL_APPROVAL_CONFIRMED || '').trim(),
    [NOTIFICATION_TEMPLATES.REJECTION_CONFIRMATION]: (process.env.MSG91_TPL_REJECTION_CONFIRMED || '').trim(),
    [NOTIFICATION_TEMPLATES.REVISED_ESTIMATE_REQUEST]: (process.env.MSG91_TPL_REVISED_ESTIMATE || '').trim(),
    [NOTIFICATION_TEMPLATES.REPAIR_COMPLETED]: (process.env.MSG91_TPL_REPAIR_COMPLETED || '').trim(),
    [NOTIFICATION_TEMPLATES.DEVICE_DELIVERED]: (process.env.MSG91_TPL_DEVICE_DELIVERED || '').trim(),
  };

  const configured = Boolean(authKey && domain && fromEmail);
  return {
    configured,
    authKey,
    domain,
    fromEmail,
    fromName,
    templateIds,
    emailEndpoint: 'https://control.msg91.com/api/v5/email/send',
  };
}

module.exports = {
  getOperationsConfig,
  getMsg91Config,
};
