const mongoose = require('mongoose');
const DeviceBrand = require('../models/deviceBrand.model');
const PublicationAuditLog = require('../models/publicationAuditLog.model');
const { PUBLICATION_ENTITY_TYPES } = require('../constants');
const { assertCanTransitionStatus, assertPublishableContent } = require('./publication.guard');
const { paginateModel } = require('../utils/pagination');
const { triggerFrontendRevalidation } = require('./revalidation.service');
const { syncSlugLockOnStatus } = require('./slug.service');

async function recordPublicationAudit({
  entityType,
  entityId,
  entitySlug = '',
  entityTitle = '',
  previousStatus,
  nextStatus,
  mode = 'SINGLE',
  actor,
  auditModel = PublicationAuditLog,
  session = null,
  replacement = false,
}) {
  if (!entityId || !nextStatus || (previousStatus === nextStatus && !replacement)) return null;
  if (auditModel === PublicationAuditLog && mongoose.connection.readyState !== 1) {
    return null;
  }
  const payload = {
    entityType,
    entityId,
    entitySlug: String(entitySlug || ''),
    entityTitle: String(entityTitle || ''),
    previousStatus: String(previousStatus || 'DRAFT'),
    nextStatus,
    mode,
    actorId: actor?._id || actor?.id || null,
    actorEmail: actor?.email || '',
  };
  return session ? (await auditModel.create([payload], { session }))[0] : await auditModel.create(payload);
}

async function bulkUpdatePublicationStatus({
  Model,
  entityType,
  ids = [],
  status,
  actor,
  statusField = 'status',
  titleField = 'title',
  auditModel = PublicationAuditLog,
}) {
  const nextStatus = assertCanTransitionStatus(status, actor);
  const uniqueIds = Array.from(new Set(ids.map((id) => String(id))));

  let updatedCount = 0;
  let unchangedCount = 0;
  const failed = [];
  const extraPaths = [];

  for (const id of uniqueIds) {
    try {
      const doc = await Model.findById(id);
      if (!doc) {
        failed.push({ id, reason: 'Record not found' });
        continue;
      }
      const prevStatus = doc[statusField];
      if (prevStatus === nextStatus) {
        unchangedCount += 1;
        continue;
      }
      assertPublishableContent(doc, nextStatus);
      doc[statusField] = nextStatus;
      syncSlugLockOnStatus(doc, prevStatus, nextStatus);
      await doc.save();
      if (entityType === PUBLICATION_ENTITY_TYPES.BRAND && doc.slug) {
        extraPaths.push(`/brands/${doc.slug}`);
      } else if (entityType === PUBLICATION_ENTITY_TYPES.BLOG && doc.slug) {
        extraPaths.push(`/blog/${doc.slug}`);
      } else if (entityType === PUBLICATION_ENTITY_TYPES.CATEGORY && doc.slug) {
        extraPaths.push(`/services/${doc.slug}`);
      } else if (entityType === PUBLICATION_ENTITY_TYPES.DEVICE_MODEL && doc.brand) {
        const brandDoc = DeviceBrand.findById !== mongoose.Model.findById || mongoose.connection.readyState === 1
          ? await DeviceBrand.findById(doc.brand).select('slug') : null;
        if (brandDoc?.slug) extraPaths.push(`/brands/${brandDoc.slug}`);
      }
      await recordPublicationAudit({
        entityType,
        entityId: doc._id,
        entitySlug: doc.slug,
        entityTitle: doc[titleField] || doc.name || doc.slug,
        previousStatus: prevStatus,
        nextStatus,
        mode: 'BULK',
        actor,
        auditModel,
      });
      updatedCount += 1;
    } catch (err) {
      failed.push({ id, reason: err?.message || 'Update failed' });
    }
  }

  if (updatedCount > 0) {
    triggerFrontendRevalidation(['/', '/services', '/blog', '/sitemap.xml', ...extraPaths]);
  }
  return { status: nextStatus, updatedCount, unchangedCount, failed };
}

async function listPublicationAudit(query = {}) {
  const filter = {};
  if (typeof query.entityType === 'string' && Object.values(PUBLICATION_ENTITY_TYPES).includes(query.entityType)) {
    filter.entityType = query.entityType;
  }
  return await paginateModel(PublicationAuditLog, {
    filter,
    query,
    allowedSortFields: ['createdAt', 'entityType'],
  });
}

module.exports = {
  recordPublicationAudit,
  bulkUpdatePublicationStatus,
  listPublicationAudit,
};
