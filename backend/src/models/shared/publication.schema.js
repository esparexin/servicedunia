const { CONTENT_STATUS } = require('../../constants');

const STATUS_FIELD = {
  type: String,
  enum: Object.values(CONTENT_STATUS),
  default: CONTENT_STATUS.DRAFT,
  index: true,
};

function attachStatusVirtuals(schema) {
  schema.set('toJSON', { virtuals: true });
  schema.set('toObject', { virtuals: true });

  schema.virtual('isActive').get(function () {
    return this.status === CONTENT_STATUS.PUBLISHED;
  });

  schema.virtual('isPublished').get(function () {
    return this.status === CONTENT_STATUS.PUBLISHED;
  });

  schema.virtual('isArchived').get(function () {
    return this.status === CONTENT_STATUS.ARCHIVED;
  });
}

module.exports = {
  STATUS_FIELD,
  attachStatusVirtuals,
};
