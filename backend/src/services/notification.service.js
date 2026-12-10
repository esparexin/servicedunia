const NotificationLog = require('../models/notificationLog.model');
const JobSheet = require('../models/jobSheet.model');
const { getMsg91Config, getOperationsConfig } = require('../config/operations');
const {
  NOTIFICATION_CHANNELS,
  NOTIFICATION_DELIVERY_STATUS,
  NOTIFICATION_TEMPLATES,
} = require('../constants');
const msg91Provider = require('../providers/msg91.provider');
const { buildTemplateVariables } = require('../templates/notifications');
const { maskEmail } = require('../utils/tokens');

const RETRY_UNSAFE_ACTION_TEMPLATES = new Set([
  NOTIFICATION_TEMPLATES.JOB_SHEET_CONFIRMATION,
  NOTIFICATION_TEMPLATES.REPAIR_APPROVAL_REQUEST,
  NOTIFICATION_TEMPLATES.REVISED_ESTIMATE_REQUEST,
]);

async function dispatchNotification({
  jobSheet,
  customer,
  approvalRequestId = null,
  templateKey,
  channel = NOTIFICATION_CHANNELS.EMAIL,
  viewUrl = '',
  approveUrl = '',
  rejectUrl = '',
  fetchImpl,
}) {
  const opsCfg = getOperationsConfig();
  const recipientEmail = customer?.email || '';
  const recipientMasked = maskEmail(recipientEmail);

  if (channel !== NOTIFICATION_CHANNELS.EMAIL) {
    if (channel !== NOTIFICATION_CHANNELS.WHATSAPP || !opsCfg.whatsappEnabled) {
      return await NotificationLog.create({
        jobSheet: jobSheet._id,
        customer: customer._id,
        approvalRequest: approvalRequestId,
        templateKey,
        channel,
        recipientMasked,
        status: NOTIFICATION_DELIVERY_STATUS.DISABLED,
        errorSummary: `${channel} notification channel is disabled by configuration`,
      });
    }
  }

  const msg91Cfg = getMsg91Config();
  const templateId = msg91Cfg.templateIds[templateKey] || '';
  const variables = buildTemplateVariables({
    templateKey,
    jobSheet,
    customer,
    viewUrl,
    approveUrl,
    rejectUrl,
  });

  const result = await msg91Provider.sendEmail({
    toEmail: recipientEmail,
    toName: customer?.name,
    templateId,
    variables,
    fetchImpl,
  });

  return await NotificationLog.create({
    jobSheet: jobSheet._id,
    customer: customer._id,
    approvalRequest: approvalRequestId,
    templateKey,
    channel: NOTIFICATION_CHANNELS.EMAIL,
    recipientMasked,
    status: result.accepted
      ? NOTIFICATION_DELIVERY_STATUS.ACCEPTED_BY_PROVIDER
      : NOTIFICATION_DELIVERY_STATUS.FAILED,
    providerMessageId: result.providerMessageId,
    errorSummary: result.errorSummary,
    sentAt: new Date(),
  });
}

async function listJobSheetNotifications(jobSheetId) {
  return await NotificationLog.find({ jobSheet: jobSheetId }).sort({ sentAt: -1 }).limit(50);
}

async function retryNotification(jobSheetId, logId, fetchImpl) {
  const log = await NotificationLog.findOne({ _id: logId, jobSheet: jobSheetId });
  if (!log) throw Object.assign(new Error('Notification log not found'), { status: 404 });

  if (RETRY_UNSAFE_ACTION_TEMPLATES.has(log.templateKey)) {
    throw Object.assign(
      new Error('Use Reissue Link or Resend Approval Request for notifications containing secret access/approval URLs'),
      { status: 400 },
    );
  }

  const jobSheet = await JobSheet.findById(jobSheetId)
    .populate('customer', 'name email phone')
    .populate('device', 'deviceType brand model serialOrImei');
  if (!jobSheet || !jobSheet.customer) {
    throw Object.assign(new Error('Job Sheet or customer not found'), { status: 404 });
  }

  return await dispatchNotification({
    jobSheet,
    customer: jobSheet.customer,
    approvalRequestId: log.approvalRequest || null,
    templateKey: log.templateKey,
    channel: log.channel,
    fetchImpl,
  });
}

module.exports = {
  dispatchNotification,
  listJobSheetNotifications,
  retryNotification,
};
