const { APPS, PERMISSIONS, hasPermission } = require('@servicedunia/contracts');
const { recordAuditEvent } = require('../audit.service');
const { escapeRegex } = require('../../utils/pagination');

function optStr(val) {
  return val === null || val === undefined || val === '' ? undefined : val;
}

function unsetNullishFields(doc, patch, fields) {
  for (const field of fields) {
    if (patch[field] === null || patch[field] === '') {
      doc.set(field, undefined);
      delete patch[field];
    }
  }
}

function pickDefinedOptional(source, fields) {
  const out = {};
  for (const field of fields) {
    const val = optStr(source[field]);
    if (val !== undefined) out[field] = val;
  }
  return out;
}

const buildTextFieldOr = (rx) => [
  { name: rx },
  { model: rx },
  { mpn: rx },
  { 'variants.model': rx },
  { 'variants.mpn': rx },
  { 'variants.sku': rx },
];

function buildQuoteProductSearchOr(rawQuery, context = {}) {
  const trimmed = String(rawQuery || '').trim().replace(/\s+/g, ' ');
  const safe = escapeRegex(trimmed);
  if (!safe) return null;
  const clauses = buildTextFieldOr({ $regex: safe, $options: 'i' });
  const tokens = trimmed.split(' ').filter(Boolean);
  if (tokens.length > 1 && tokens.length <= 6) {
    clauses.push({
      $and: tokens.map((tok) => ({ $or: buildTextFieldOr({ $regex: escapeRegex(tok), $options: 'i' }) })),
    });
  }
  if (Array.isArray(context.brandIds) && context.brandIds.length > 0) {
    clauses.push({ brandId: { $in: context.brandIds } });
  }
  if (Array.isArray(context.categoryIds) && context.categoryIds.length > 0) {
    clauses.push({ categoryIds: { $in: context.categoryIds } });
  }
  for (const specClause of context.specClauses || []) {
    clauses.push(specClause);
  }
  return clauses;
}

const toIso = (val) => (val ? new Date(val).toISOString() : new Date().toISOString());

async function listPagedNamedQuoteDocs({ Model, extraFilter = {}, sort, query = {} }) {
  const filter = { ...extraFilter };
  if (query.status && query.status !== 'all') filter.status = query.status;
  if (query.q) {
    const safe = escapeRegex(query.q.trim());
    filter.$or = [{ name: { $regex: safe, $options: 'i' } }, { slug: { $regex: safe, $options: 'i' } }];
  }
  const limit = Math.min(Number(query.limit) || 50, 100);
  const offset = Math.max(Number(query.offset) || 0, 0);
  const [rows, total] = await Promise.all([
    Model.find(filter).sort(sort).skip(offset).limit(limit).lean(),
    Model.countDocuments(filter),
  ]);
  return { rows, total };
}

function assertCanMutateProductPricing(body = {}, existing = null, actor = null) {
  if (!actor || hasPermission(actor, PERMISSIONS.QUOTE_PRODUCTS_PRICING_WRITE)) return;
  const checks = [
    ['mrpPaise', 0],
    ['offerPricePaise', 0],
    ['discountValue', 0],
  ];
  const touchesNumeric = checks.some(([k, def]) => {
    if (body[k] === undefined || body[k] === null) return false;
    const base = existing ? existing[k] ?? def : def;
    return Number(body[k]) !== Number(base);
  });
  const touchesDiscountType =
    body.discountType !== undefined &&
    body.discountType !== null &&
    body.discountType !== (existing ? existing.discountType ?? 'none' : 'none');
  if (touchesNumeric || touchesDiscountType) {
    throw Object.assign(new Error('Not authorized to modify product pricing'), { status: 403 });
  }
}

async function auditQuoteAction(actor, action, resourceType, resourceId, summary, metadata, strict = false) {
  return recordAuditEvent(
    { actor, app: APPS.QUOTE, action, resourceType, resourceId, summary, metadata },
    { strict },
  );
}

function cleanVerificationSourcesList(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((s) => ({ label: String(s?.label || '').trim(), url: String(s?.url || '').trim() }))
    .filter((s) => s.label && s.url);
}

module.exports = {
  assertCanMutateProductPricing,
  auditQuoteAction,
  buildQuoteProductSearchOr,
  cleanVerificationSourcesList,
  listPagedNamedQuoteDocs,
  optStr,
  pickDefinedOptional,
  toIso,
  unsetNullishFields,
};
