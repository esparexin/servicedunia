const crypto = require('node:crypto');
const { BUSINESS_SETTINGS, ERROR_CODES, QUOTE_STORAGE_KEYS } = require('@servicedunia/contracts');
const { getJwtConfig, isOriginAllowed } = require('../config/security');
const QuoteGuestSession = require('../models/quoteGuestSession.model');
const { sendError } = require('../utils/response');
const { generateSecureToken, hashToken } = require('../utils/tokens');

function parseCookies(header) {
  const map = {};
  const raw = String(header || '');
  if (!raw) return map;
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      map[key] = decodeURIComponent(val);
    } catch {
      map[key] = val;
    }
  }
  return map;
}

let warnedFallbackSecret = false;

function getGuestSigningSecret() {
  const dedicated = (process.env.GUEST_COOKIE_SECRET || '').trim();
  if (dedicated) return dedicated;
  if (process.env.NODE_ENV === 'production' && !warnedFallbackSecret) {
    warnedFallbackSecret = true;
    console.warn('[Security] GUEST_COOKIE_SECRET is unset; configure a dedicated secret separate from JWT_SECRET.');
  }
  return getJwtConfig().secret;
}

function signGuestCookieToken(rawToken) {
  const sig = crypto.createHmac('sha256', getGuestSigningSecret()).update(rawToken).digest('base64url');
  return `${rawToken}.${sig}`;
}

function verifyGuestCookieToken(cookieValue) {
  const str = String(cookieValue || '');
  const dot = str.indexOf('.');
  if (dot <= 0) return null;
  const rawToken = str.slice(0, dot);
  const providedSig = str.slice(dot + 1);
  if (!rawToken || !providedSig) return null;
  const expectedSig = crypto.createHmac('sha256', getGuestSigningSecret()).update(rawToken).digest('base64url');
  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return rawToken;
}

function buildCookieOptions(expiresAt) {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: expiresAt,
  };
}

function enforceGuestCsrf(req, res, next) {
  const method = String(req.method || 'GET').toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return next();
  const originHeader = req.get('origin') || req.get('referer') || '';
  if (!originHeader) return next();
  let candidateOrigin;
  try {
    candidateOrigin = new URL(originHeader).origin;
  } catch {
    return sendError(res, 'Forbidden origin', 403, req.originalUrl, { code: ERROR_CODES.FORBIDDEN });
  }
  const extra = [BUSINESS_SETTINGS.domain];
  const hostHeader = req.get('host');
  if (hostHeader) {
    extra.push(`${req.protocol || 'http'}://${hostHeader}`, `https://${hostHeader}`);
  }
  if (!isOriginAllowed(candidateOrigin, extra)) {
    return sendError(res, 'Cross-site request blocked', 403, req.originalUrl, { code: ERROR_CODES.FORBIDDEN });
  }
  return next();
}

async function resolveGuestSession(req, _res, next) {
  try {
    const cookies = parseCookies(req.headers.cookie);
    const signed = cookies[QUOTE_STORAGE_KEYS.GUEST_COOKIE_NAME];
    const rawToken = verifyGuestCookieToken(signed);
    if (!rawToken) return next();
    const session = await QuoteGuestSession.findOne({
      sessionTokenHash: hashToken(rawToken),
      expiresAt: { $gt: new Date() },
    });
    if (session) req.guestSession = session;
    return next();
  } catch (err) {
    return next(err);
  }
}

async function requireGuestSession(req, res, next) {
  await resolveGuestSession(req, res, (err) => {
    if (err) return next(err);
    if (!req.guestSession) {
      return sendError(res, 'Guest quotation session not found or expired', 401, req.originalUrl, {
        code: ERROR_CODES.UNAUTHORIZED,
      });
    }
    return next();
  });
}

async function getOrCreateGuestSession(req, res, profile = {}) {
  const ttlMs = QUOTE_STORAGE_KEYS.GUEST_SESSION_TTL_DAYS * 24 * 60 * 60 * 1000;
  const expiresAt = new Date(Date.now() + ttlMs);
  if (req.guestSession) {
    const updates = { expiresAt };
    if (profile.customerName) updates.customerName = profile.customerName;
    if (profile.customerEmail !== undefined) updates.customerEmail = profile.customerEmail || null;
    if (profile.customerPhone !== undefined) updates.customerPhone = profile.customerPhone || null;
    if (profile.customerAddress !== undefined) updates.customerAddress = profile.customerAddress || null;
    await QuoteGuestSession.updateOne({ _id: req.guestSession._id }, { $set: updates });
    return Object.assign(req.guestSession, updates);
  }
  const rawToken = generateSecureToken();
  const created = await QuoteGuestSession.create({
    sessionTokenHash: hashToken(rawToken),
    customerName: profile.customerName || null,
    customerEmail: profile.customerEmail || null,
    customerPhone: profile.customerPhone || null,
    customerAddress: profile.customerAddress || null,
    expiresAt,
  });
  res.cookie(QUOTE_STORAGE_KEYS.GUEST_COOKIE_NAME, signGuestCookieToken(rawToken), buildCookieOptions(expiresAt));
  req.guestSession = created;
  return created;
}

module.exports = {
  enforceGuestCsrf,
  getOrCreateGuestSession,
  parseCookies,
  requireGuestSession,
  resolveGuestSession,
  signGuestCookieToken,
  verifyGuestCookieToken,
};
