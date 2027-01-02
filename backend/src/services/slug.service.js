const mongoose = require('mongoose');
const slugify = require('slugify');
const { ERROR_CODES } = require('@servicedunia/contracts');
const { CONTENT_STATUS } = require('../constants');
const PublicationAuditLog = require('../models/publicationAuditLog.model');

const SLUG_LOCK_MESSAGE =
  'Published URL slug is permanently locked. Use an approved URL migration with a permanent redirect.';

function createSlugError(message, status, code, fieldErrors) {
  return Object.assign(new Error(message), { status, code, fieldErrors });
}

/**
 * Generate and validate a canonical lowercase URL slug from a title or name.
 */
function generateCanonicalSlug(rawValue, { fieldName = 'title', slugBuilder } = {}) {
  const source = String(rawValue || '').trim();
  const slug = slugBuilder
    ? slugBuilder(source)
    : slugify(source, { lower: true, strict: true });
  if (!slug) {
    throw createSlugError(
      `A valid URL slug could not be generated from ${fieldName}; include letters or numbers.`,
      400,
      ERROR_CODES.VALIDATION_ERROR,
      { [fieldName]: 'Include letters or numbers to generate a valid URL slug.' },
    );
  }
  return slug;
}

/**
 * Determine whether a document is currently published or was previously published.
 */
async function hasEverBeenPublished(
  doc,
  { statusField = 'status', auditModel = PublicationAuditLog } = {},
) {
  if (!doc) return false;
  if (doc.slugLocked === true || doc[statusField] === CONTENT_STATUS.PUBLISHED) {
    return true;
  }
  if (doc._id && auditModel && mongoose.connection.readyState === 1) {
    const priorPublish = await auditModel.exists({
      entityId: doc._id,
      nextStatus: CONTENT_STATUS.PUBLISHED,
    });
    return Boolean(priorPublish);
  }
  return false;
}

/**
 * Permanently ratchet slugLocked to true whenever a record is or becomes PUBLISHED.
 */
function syncSlugLockOnStatus(doc, prevStatus, nextStatus) {
  if (!doc) return false;
  if (
    doc.slugLocked === true ||
    prevStatus === CONTENT_STATUS.PUBLISHED ||
    nextStatus === CONTENT_STATUS.PUBLISHED
  ) {
    doc.slugLocked = true;
    return true;
  }
  return false;
}

/**
 * Verify no other document uses the target slug; throws structured 409 Conflict if taken.
 */
async function assertNoSlugConflict({ Model, slug, excludeId, fieldName = 'title', scopeFilter = {} }) {
  if (!Model || typeof Model.findOne !== 'function') return;
  if (Model.findOne === mongoose.Model.findOne && mongoose.connection.readyState !== 1) {
    return;
  }
  const hasSoftDelete = Boolean(Model.schema && typeof Model.schema.path === 'function' && Model.schema.path('isDeleted'));
  const query = {
    ...scopeFilter,
    slug,
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    ...(hasSoftDelete ? { isDeleted: { $in: [false, true] } } : {}),
  };
  const existing = await Model.findOne(query);
  if (existing) {
    throw createSlugError(
      `A record with URL slug "${slug}" already exists. Choose a unique ${fieldName}.`,
      409,
      ERROR_CODES.CONFLICT,
      {
        slug: 'This URL slug is already in use.',
        [fieldName]: `Another record already uses this ${fieldName} / URL slug.`,
      },
    );
  }
}

async function resolveSlugForCreate({
  sourceText,
  requestedSlug,
  Model,
  fieldName = 'title',
  slugBuilder,
  scopeFilter = {},
}) {
  const slug = generateCanonicalSlug(requestedSlug ?? sourceText, { fieldName, slugBuilder });
  await assertNoSlugConflict({ Model, slug, fieldName, scopeFilter });
  return slug;
}

async function resolveSlugForUpdate({
  doc,
  nextSourceText,
  requestedSlug,
  statusField = 'status',
  fieldName = 'title',
  Model,
  slugBuilder,
  scopeFilter = {},
  auditModel = PublicationAuditLog,
}) {
  const locked = await hasEverBeenPublished(doc, { statusField, auditModel });
  if (locked) {
    doc.slugLocked = true;
    if (requestedSlug !== undefined) {
      const normalized = generateCanonicalSlug(requestedSlug, { fieldName: 'slug', slugBuilder });
      if (normalized !== doc.slug) {
        throw createSlugError(SLUG_LOCK_MESSAGE, 409, ERROR_CODES.CONFLICT, {
          slug: SLUG_LOCK_MESSAGE,
        });
      }
    }
    return { slug: doc.slug, slugChanged: false, slugLocked: true };
  }

  if (requestedSlug === undefined && nextSourceText === undefined) {
    return { slug: doc.slug, slugChanged: false, slugLocked: false };
  }

  const nextSlug = generateCanonicalSlug(requestedSlug ?? nextSourceText, { fieldName, slugBuilder });
  if (nextSlug === doc.slug) {
    return { slug: doc.slug, slugChanged: false, slugLocked: false };
  }

  await assertNoSlugConflict({ Model, slug: nextSlug, excludeId: doc._id, fieldName, scopeFilter });
  return { slug: nextSlug, slugChanged: true, slugLocked: false };
}

async function assertCategoryUnlockedForService({
  serviceDoc,
  nextCategoryId,
  auditModel = PublicationAuditLog,
}) {
  if (!serviceDoc?.category || !nextCategoryId) return;
  const currentCatId =
    typeof serviceDoc.category === 'object' && serviceDoc.category._id
      ? String(serviceDoc.category._id)
      : String(serviceDoc.category);
  if (currentCatId === String(nextCategoryId)) return;

  const locked = await hasEverBeenPublished(serviceDoc, { statusField: 'status', auditModel });
  if (locked) {
    throw createSlugError(
      'Service category cannot be changed after publication without an approved permanent redirect.',
      409,
      ERROR_CODES.CONFLICT,
      {
        category: 'Category is locked after first publication to preserve the canonical service URL.',
      },
    );
  }
}

async function applySlugUpdateToPayload({
  doc,
  payload,
  sourceField = 'title',
  statusField = 'status',
  Model,
  slugBuilder,
  scopeFilter = {},
  auditModel = PublicationAuditLog,
}) {
  const nextSourceText =
    payload[sourceField] !== undefined && payload[sourceField] !== doc[sourceField]
      ? payload[sourceField]
      : undefined;
  const { slug: resolvedSlug, slugChanged, slugLocked } = await resolveSlugForUpdate({
    doc,
    nextSourceText,
    requestedSlug: payload.slug,
    statusField,
    fieldName: sourceField,
    Model,
    slugBuilder,
    scopeFilter,
    auditModel,
  });
  if (slugChanged) payload.slug = resolvedSlug;
  else delete payload.slug;
  if (slugLocked) payload.slugLocked = true;
}

module.exports = {
  SLUG_LOCK_MESSAGE,
  generateCanonicalSlug,
  hasEverBeenPublished,
  syncSlugLockOnStatus,
  assertNoSlugConflict,
  resolveSlugForCreate,
  resolveSlugForUpdate,
  applySlugUpdateToPayload,
  assertCategoryUnlockedForService,
};
