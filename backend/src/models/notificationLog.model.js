const mongoose = require('mongoose');
const { NOTIFICATION_CHANNELS, NOTIFICATION_DELIVERY_STATUS, NOTIFICATION_TEMPLATES } = require('../constants');

const notificationLogSchema = new mongoose.Schema(
  {
    jobSheet: { type: mongoose.Schema.Types.ObjectId, ref: 'JobSheet', required: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    approvalRequest: { type: mongoose.Schema.Types.ObjectId, ref: 'RepairApprovalRequest', default: null },
    templateKey: { type: String, enum: Object.values(NOTIFICATION_TEMPLATES), required: true },
    channel: { type: String, enum: Object.values(NOTIFICATION_CHANNELS), required: true },
    recipientMasked: { type: String, required: true },
    status: { type: String, enum: Object.values(NOTIFICATION_DELIVERY_STATUS), required: true },
    providerMessageId: { type: String, default: '' },
    errorSummary: { type: String, default: '' },
    variables: { type: mongoose.Schema.Types.Mixed, select: false },
    sentAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

notificationLogSchema.index({ jobSheet: 1, sentAt: -1 });

module.exports = mongoose.model('NotificationLog', notificationLogSchema);
