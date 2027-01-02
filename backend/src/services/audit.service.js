const mongoose = require('mongoose');
const {
  APPS,
  AUDIT_OUTCOMES,
  ERROR_CODES,
  auditLogDtoSchema,
  auditLogListQuerySchema,
  paginatedAuditLogResponseSchema,
  parseWithContractSchema,
} = require('@servicedunia/contracts');
const AuditLog = require('../models/auditLog.model');
const { escapeRegex, paginateModel } = require('../utils/pagination');

const SECRET_KEY_RE = /password|token|secret|authorization|cookie|hash|jwt/i;
const EMAIL_KEY_RE = /email/i;
const PHONE_KEY_RE = /phone|mobile/i;
const INLINE_EMAIL_RE = /\b([a-z0-9._%+-]{1,2})[a-z0-9._%+-]*@([a-z0-9.-]+\.[a-z]{2,})\b/gi;
const INLINE_PHONE_RE = /\b(?:\+?91[\s-]?)?[6-9]\d{9}\b/g;

function maskEmail(raw) {
  const str = String(raw || '').trim();
  const at = str.indexOf('@');
  if (at <= 0) return '[REDACTED_EMAIL]';
  const local = str.slice(0, at);
  return `${local.slice(0, Math.min(2, local.length))}***${str.slice(at)}`;
}

function maskPhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length < 4) return '****';
  return `${'*'.repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
}

function sanitizeText(text) {
  return String(text || '')
    .replace(INLINE_EMAIL_RE, (_, p, d) => `${p}***@${d}`)
    .replace(INLINE_PHONE_RE, (m) => maskPhone(m))
    .slice(0, 400);
}

function redactMetadata(value, keyHint = '', depth = 0) {
  if (value === null || value === undefined) return undefined;
  if (depth > 4) return '[TRUNCATED]';
  if (SECRET_KEY_RE.test(keyHint)) return '[REDACTED]';
  if (EMAIL_KEY_RE.test(keyHint) && typeof value === 'string') return maskEmail(value);
  if (PHONE_KEY_RE.test(keyHint) && typeof value === 'string') return maskPhone(value);
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.slice(0, 25).map((item) => redactMetadata(item, keyHint, depth + 1));
  if (typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      const cleaned = redactMetadata(v, k, depth + 1);
      if (cleaned !== undefined) out[k] = cleaned;
    }
    return Object.keys(out).length > 0 ? out : undefined;
  }
  if (typeof value === 'string') return sanitizeText(value);
  return value;
}

function canWriteAuditDb(auditModel) {
  return auditModel !== AuditLog || mongoose.connection?.readyState === 1;
}

/**
 * Record a centralized audit event with secret/PII redaction.
 * Strict mode propagates DB write failures so critical security/financial mutations fail closed.
 */
async function recordAuditEvent(
  {
    actor = null,
    app = APPS.ADMIN,
    action,
    resourceType,
    resourceId = null,
    summary,
    outcome = AUDIT_OUTCOMES.SUCCESS,
    metadata,
    requestId,
  },
  { strict = false, session = null, auditModel = AuditLog } = {},
) {
  if (!action || !resourceType || !summary) return null;
  if (!canWriteAuditDb(auditModel)) return null;

  const redactedMeta = metadata !== undefined ? redactMetadata(metadata) : undefined;
  const payload = {
    actorId: actor?._id || actor?.id || null,
    actorEmail: actor?.email ? String(actor.email).trim().toLowerCase() : '',
    actorRole: actor?.role ? String(actor.role) : '',
    app,
    action: String(action),
    resourceType: String(resourceType),
    resourceId: resourceId ? String(resourceId) : null,
    summary: sanitizeText(summary),
    outcome,
    ...(redactedMeta !== undefined ? { metadata: redactedMeta } : {}),
    ...(requestId ? { requestId: String(requestId) } : {}),
  };

  try {
    return session ? (await auditModel.create([payload], { session }))[0] : await auditModel.create(payload);
  } catch (err) {
    console.error(`[AuditError] action=${action} resource=${resourceType} err=${err?.message || 'unknown'}`);
    if (strict) throw err;
    return null;
  }
}

function mapAuditLogDto(doc) {
  const plain = doc && typeof doc.toObject === 'function' ? doc.toObject() : doc || {};
  return auditLogDtoSchema.parse({
    id: String(plain._id),
    actorId: plain.actorId ? String(plain.actorId) : null,
    actorEmail: plain.actorEmail || 'system',
    ...(plain.actorRole ? { actorRole: plain.actorRole } : {}),
    app: plain.app,
    action: plain.action,
    resourceType: plain.resourceType,
    resourceId: plain.resourceId ? String(plain.resourceId) : null,
    summary: plain.summary,
    outcome: plain.outcome || AUDIT_OUTCOMES.SUCCESS,
    ...(plain.metadata && typeof plain.metadata === 'object' ? { metadata: plain.metadata } : {}),
    ...(plain.requestId ? { requestId: plain.requestId } : {}),
    createdAt: plain.createdAt ? new Date(plain.createdAt).toISOString() : new Date().toISOString(),
  });
}

async function listAuditLogs(rawQuery = {}) {
  const parsedQuery = parseWithContractSchema(auditLogListQuerySchema, rawQuery);
  if (!parsedQuery.ok) {
    throw Object.assign(new Error(parsedQuery.message || 'Invalid audit log filter query'), {
      status: 400,
      code: ERROR_CODES.VALIDATION_ERROR,
      fieldErrors: parsedQuery.fieldErrors,
    });
  }
  const query = parsedQuery.data;
  const filter = {};
  if (query.app) filter.app = query.app;
  if (query.action) filter.action = query.action;
  if (query.outcome) filter.outcome = query.outcome;
  if (query.q) {
    const rx = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ actorEmail: rx }, { summary: rx }, { resourceType: rx }, { action: rx }];
  }
  const result = await paginateModel(AuditLog, {
    filter,
    query,
    allowedSortFields: ['createdAt', 'app', 'action', 'outcome'],
    defaultSortField: 'createdAt',
    defaultSortOrder: 'desc',
  });
  return paginatedAuditLogResponseSchema.parse({
    items: (result.items || []).map(mapAuditLogDto),
    pagination: result.pagination,
  });
}

module.exports = {
  maskEmail,
  maskPhone,
  redactMetadata,
  recordAuditEvent,
  listAuditLogs,
  mapAuditLogDto,
};
