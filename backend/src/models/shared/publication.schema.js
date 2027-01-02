const mongoose = require('mongoose');
const { ERROR_CODES } = require('@servicedunia/contracts');
const { CONTENT_STATUS } = require('../../constants');

const STATUS_FIELD = {
  type: String,
  enum: Object.values(CONTENT_STATUS),
  default: CONTENT_STATUS.DRAFT,
};

const NAV_VISIBLE_FIELD = {
  type: Boolean,
  default: true,
  index: true,
};

const SLUG_LOCKED_FIELD = {
  type: Boolean,
  default: false,
};

const VERIFICATION_SOURCE_SUBSCHEMA = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true, maxlength: 120 },
    url: { type: String, required: true, trim: true, maxlength: 400 },
  },
  { _id: false },
);

function createLockedConflictError(message, fieldErrors) {
  return Object.assign(new Error(message), {
    status: 409,
    code: ERROR_CODES.CONFLICT,
    fieldErrors,
  });
}

function stripInternalPersistence(_doc, ret) {
  delete ret.slugLocked;
  return ret;
}

function attachStatusVirtuals(schema) {
  schema.set('toJSON', { virtuals: true, transform: stripInternalPersistence });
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

function extractUpdateField(update, key) {
  if (!update || typeof update !== 'object') return undefined;
  if (update.$set && Object.prototype.hasOwnProperty.call(update.$set, key)) return update.$set[key];
  if (Object.prototype.hasOwnProperty.call(update, key)) return update[key];
  return undefined;
}

function attachSlugLock(schema, statusField = 'status') {
  const existingToJson = schema.get('toJSON') || {};
  schema.set('toJSON', { ...existingToJson, transform: stripInternalPersistence });

  schema.post('init', function () {
    this._wasSlugLocked = Boolean(this.slugLocked || this[statusField] === CONTENT_STATUS.PUBLISHED);
  });

  schema.pre('validate', async function (next) {
    try {
      if (this[statusField] === CONTENT_STATUS.PUBLISHED) {
        this.slugLocked = true;
      }
      let wasLocked = Boolean(this._wasSlugLocked);
      let persistedSlug = null;
      if (!this.isNew && !wasLocked && this.isModified('slug') && mongoose.connection.readyState === 1) {
        const latest = await this.constructor
          .findById(this._id)
          .select(`slug slugLocked ${statusField}`)
          .lean();
        if (latest && (latest.slugLocked || latest[statusField] === CONTENT_STATUS.PUBLISHED)) {
          wasLocked = true;
          persistedSlug = latest.slug;
        }
      }
      if (!this.isNew && wasLocked) {
        this.slugLocked = true;
        if (this.isModified('slug') && (persistedSlug === null || this.slug !== persistedSlug)) {
          return next(
            createLockedConflictError(
              'Published URL slug is permanently locked. Use an approved URL migration with a permanent redirect.',
              { slug: 'Published URL slug is permanently locked.' },
            ),
          );
        }
      }
      return next();
    } catch (err) {
      return next(err);
    }
  });

  schema.pre('insertMany', function (next, docs) {
    if (Array.isArray(docs)) {
      for (const item of docs) {
        if (item && item[statusField] === CONTENT_STATUS.PUBLISHED) item.slugLocked = true;
      }
    }
    return next();
  });

  schema.pre(['findOneAndUpdate', 'updateOne', 'updateMany'], async function (next) {
    try {
      const update = this.getUpdate() || {};
      const nextStatus = extractUpdateField(update, statusField);
      const nextSlug = extractUpdateField(update, 'slug');
      const nextLocked = extractUpdateField(update, 'slugLocked');
      const nextCategory = extractUpdateField(update, 'category');

      if (nextStatus === CONTENT_STATUS.PUBLISHED) {
        if (update.$set) update.$set.slugLocked = true;
        else update.slugLocked = true;
        if (update.$unset && 'slugLocked' in update.$unset) delete update.$unset.slugLocked;
      }

      if (nextSlug === undefined && nextLocked !== false && nextCategory === undefined) {
        return next();
      }
      if (mongoose.connection.readyState !== 1) return next();

      const docs = await this.model
        .find(this.getFilter())
        .select(`slug slugLocked ${statusField} category`)
        .lean();
      for (const doc of docs) {
        if (!doc.slugLocked && doc[statusField] !== CONTENT_STATUS.PUBLISHED) continue;
        if (nextLocked === false) {
          return next(createLockedConflictError('slugLocked cannot be disabled after publication.', { slug: 'URL slug lock is permanent.' }));
        }
        if (nextSlug !== undefined && nextSlug !== doc.slug) {
          return next(createLockedConflictError('Published URL slug is permanently locked.', { slug: 'Published URL slug is permanently locked.' }));
        }
        if (nextCategory !== undefined && doc.category && String(nextCategory) !== String(doc.category)) {
          return next(createLockedConflictError('Service category cannot be changed after publication.', { category: 'Category is locked after first publication.' }));
        }
      }
      return next();
    } catch (err) {
      return next(err);
    }
  });
}

module.exports = {
  STATUS_FIELD,
  NAV_VISIBLE_FIELD,
  SLUG_LOCKED_FIELD,
  VERIFICATION_SOURCE_SUBSCHEMA,
  attachStatusVirtuals,
  attachSlugLock,
};
