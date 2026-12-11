const mongoose = require('mongoose');
const { PUBLICATION_ENTITY_TYPES } = require('../constants');

const publicationAuditLogSchema = new mongoose.Schema(
  {
    entityType: {
      type: String,
      enum: Object.values(PUBLICATION_ENTITY_TYPES),
      required: true,
      index: true,
    },
    entityId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    entitySlug: { type: String, default: '', trim: true },
    entityTitle: { type: String, default: '', trim: true },
    previousStatus: { type: String, required: true, trim: true },
    nextStatus: { type: String, required: true, trim: true },
    mode: { type: String, enum: ['SINGLE', 'BULK'], default: 'SINGLE' },
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
    actorEmail: { type: String, default: '', trim: true },
  },
  { timestamps: true },
);

publicationAuditLogSchema.index({ entityType: 1, createdAt: -1 });

module.exports = mongoose.model('PublicationAuditLog', publicationAuditLogSchema);
