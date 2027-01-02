const mongoose = require('mongoose');
const { storeDraftSchema, publishStoreSchema } = require('@servicedunia/contracts');
const { STATUS_FIELD } = require('./shared/publication.schema');

// Separate snapshots let editors stage a replacement without touching the public projection.
const schema = new mongoose.Schema({
  draft: { type: mongoose.Schema.Types.Mixed, required: true, validate: value => storeDraftSchema.safeParse(value).success },
  live: { type: mongoose.Schema.Types.Mixed, validate: value => publishStoreSchema.safeParse(value).success },
  pending: { type: Boolean, default: true },
  status: STATUS_FIELD,
}, { timestamps: true, optimisticConcurrency: true });
schema.index({ status: 1, 'live.page': 1, 'live.visible': 1, 'live.order': 1 });

module.exports = mongoose.model('Storefront', schema);
