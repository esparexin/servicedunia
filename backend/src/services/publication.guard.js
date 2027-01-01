const { CONTENT_STATUS, ROLES } = require('../constants');

const CONTENT_ALLOWED = Object.values(CONTENT_STATUS);

function isSuperAdmin(actor) {
  return actor?.role === ROLES.SUPER_ADMIN;
}

function stripLegacyFlags(payload = {}) {
  const clean = { ...payload };
  delete clean.isActive;
  delete clean.isArchived;
  delete clean.isPublished;
  return clean;
}

function resolveCreateStatus(payload = {}, actor, allowed = CONTENT_ALLOWED) {
  const requested = payload.status;
  const legacyAttempt =
    payload.isActive === true || payload.isPublished === true || payload.isArchived === true;

  if (!isSuperAdmin(actor)) {
    if (payload.navVisible !== undefined) {
      throw Object.assign(new Error('Only Super Admin may configure navigation visibility'), { status: 403 });
    }
    if ((requested && requested !== CONTENT_STATUS.DRAFT) || legacyAttempt) {
      throw Object.assign(new Error('Only Super Admin may publish or archive content'), { status: 403 });
    }
    return CONTENT_STATUS.DRAFT;
  }

  if (requested !== undefined) {
    if (!allowed.includes(requested)) {
      throw Object.assign(new Error('Invalid publication status'), { status: 400 });
    }
    return requested;
  }
  return CONTENT_STATUS.DRAFT;
}

function assertCanUpdateContent(existingDoc, payload = {}, actor, allowed = CONTENT_ALLOWED) {
  const currentStatus = existingDoc?.status || CONTENT_STATUS.DRAFT;
  const superAdmin = isSuperAdmin(actor);
  const hasStatusChange = payload.status !== undefined && payload.status !== currentStatus;
  const legacyAttempt =
    payload.isActive !== undefined || payload.isPublished !== undefined || payload.isArchived !== undefined;

  if (!superAdmin) {
    if (currentStatus !== CONTENT_STATUS.DRAFT) {
      throw Object.assign(
        new Error('Published or archived content can only be modified or unpublished by Super Admin'),
        { status: 403 },
      );
    }
    if (hasStatusChange || legacyAttempt) {
      throw Object.assign(new Error('Only Super Admin may publish or archive content'), { status: 403 });
    }
    if (payload.navVisible !== undefined && payload.navVisible !== (existingDoc?.navVisible ?? true)) {
      throw Object.assign(new Error('Only Super Admin may change navigation visibility'), { status: 403 });
    }
    return;
  }

  if (payload.status !== undefined && !allowed.includes(payload.status)) {
    throw Object.assign(new Error('Invalid publication status'), { status: 400 });
  }
}

function assertCanTransitionStatus(targetStatus, actor, allowed = CONTENT_ALLOWED) {
  if (!isSuperAdmin(actor)) {
    throw Object.assign(new Error('Only Super Admin may change publication status'), { status: 403 });
  }
  if (!allowed.includes(targetStatus)) {
    throw Object.assign(new Error('Invalid publication status'), { status: 400 });
  }
  return targetStatus;
}

const UNPUBLISHABLE_PATTERNS = [
  /\(\s*draft\b/i,
  /\bpending bench evidence\b/i,
  /\bdraft case study shell\b/i,
  /pending genuine technician bench evidence/i,
  /\[(?:add|record|document)\s+(?:verified|itemized|read-only)\b/i,
];

function assertPublishableContent(doc = {}, targetStatus = CONTENT_STATUS.PUBLISHED) {
  if (targetStatus !== CONTENT_STATUS.PUBLISHED) return;
  const fields = [doc.title, doc.name, doc.excerpt, doc.quickAnswer, doc.content, doc.shortDescription, doc.description];
  const combined = fields.filter((v) => typeof v === 'string' && v.trim()).join('\n');
  if (combined && UNPUBLISHABLE_PATTERNS.some((re) => re.test(combined))) {
    throw Object.assign(
      new Error('Draft or placeholder content cannot be published until verified details replace pending placeholders'),
      { status: 400 },
    );
  }
}

module.exports = {
  isSuperAdmin,
  stripLegacyFlags,
  resolveCreateStatus,
  assertCanUpdateContent,
  assertCanTransitionStatus,
  assertPublishableContent,
};
