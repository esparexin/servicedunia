const rateLimit = require('express-rate-limit');
const { BUSINESS_SETTINGS, ERROR_CODES } = require('@servicedunia/contracts');
const { sendError } = require('../utils/response');

const DEFAULT_DEV_ORIGINS = ['http://localhost:3000', 'http://desk.localhost:3000'];
const DEFAULT_PROD_ORIGINS = [BUSINESS_SETTINGS.domain, BUSINESS_SETTINGS.deskDomain];

const BODY_LIMITS = {
  DEFAULT: '10kb',
  CMS_CONTENT: '64kb',
};

const CMS_BODY_LIMIT_PATHS = [
  '/api/admin/blog',
  '/api/admin/services',
  '/api/admin/categories',
  '/api/admin/about',
  '/api/admin/settings',
  '/api/admin/desk',
  '/api/admin/quote',
  '/api/admin/quotations',
  '/api/public/quote/enquiries',
];

const WINDOW_15M_MS = 15 * 60 * 1000;
const RATE_LIMIT_CONFIG = {
  LOGIN_IP: { windowMs: WINDOW_15M_MS, max: 10 },
  LOGIN_ACCOUNT: { windowMs: WINDOW_15M_MS, max: 5 },
  ADMIN_API: { windowMs: WINDOW_15M_MS, max: 240 },
  SENSITIVE_OP: { windowMs: WINDOW_15M_MS, max: 30 },
  UPLOAD: { windowMs: WINDOW_15M_MS, max: 15 },
  APPROVAL: { windowMs: WINDOW_15M_MS, max: 60 },
  PUBLIC_READ: { windowMs: WINDOW_15M_MS, max: 600 },
};

/**
 * Parse and validate CORS_ORIGINS from environment.
 * Rejects wildcard '*' to protect authenticated admin APIs.
 */
function getAllowedOrigins() {
  const raw = (process.env.CORS_ORIGINS || '').trim();
  const isProd = process.env.NODE_ENV === 'production';

  if (!raw) {
    return isProd ? [...DEFAULT_PROD_ORIGINS] : [...DEFAULT_DEV_ORIGINS];
  }

  const origins = raw
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  if (origins.includes('*')) {
    throw new Error('Wildcard "*" is prohibited in CORS_ORIGINS');
  }

  for (const origin of origins) {
    let parsed;
    try {
      parsed = new URL(origin);
    } catch {
      throw new Error(`Invalid origin in CORS_ORIGINS: ${origin}`);
    }
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      throw new Error(`Unsupported protocol in CORS_ORIGINS: ${origin}`);
    }
  }

  return origins;
}

function buildExpandedAllowedOriginSet() {
  const allowedSet = new Set(getAllowedOrigins());
  if (process.env.NODE_ENV !== 'production') {
    for (const origin of [...allowedSet]) {
      try {
        const parsed = new URL(origin);
        if (parsed.hostname === 'localhost') {
          allowedSet.add(`${parsed.protocol}//127.0.0.1${parsed.port ? `:${parsed.port}` : ''}`);
        } else if (parsed.hostname === '127.0.0.1') {
          allowedSet.add(`${parsed.protocol}//localhost${parsed.port ? `:${parsed.port}` : ''}`);
        }
      } catch {
        // Already validated in getAllowedOrigins
      }
    }
  }
  return allowedSet;
}

function isOriginAllowed(origin, extraAllowed = []) {
  if (!origin) return true;
  const allowedSet = buildExpandedAllowedOriginSet();
  for (const extra of extraAllowed) allowedSet.add(extra);
  return allowedSet.has(origin);
}

function buildCorsOptions() {
  const allowedSet = buildExpandedAllowedOriginSet();

  return {
    origin(origin, callback) {
      // Allow non-browser / same-host SSR requests without an Origin header.
      if (!origin) return callback(null, true);
      if (allowedSet.has(origin)) return callback(null, true);
      const err = new Error('Origin not allowed by CORS');
      err.status = 403;
      return callback(err);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  };
}

function normalizeClientIp(req) {
  return String(req?.ip || 'unknown').replace(/^::ffff:/i, '');
}

function createRateLimiter({ windowMs, max, message, keyGenerator, skipSuccessfulRequests = false, extraSkip }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests,
    skip: (req) => (process.env.NODE_ENV === 'test' && req.headers['x-test-rate-limit'] !== '1') || Boolean(extraSkip?.(req)),
    ...(keyGenerator ? { keyGenerator } : {}),
    handler(req, res, _next, options) {
      const resetTime = req.rateLimit?.resetTime;
      const msRemaining = resetTime ? resetTime.getTime() - Date.now() : options.windowMs;
      const retryAfterSeconds = Math.max(1, Math.ceil(msRemaining / 1000));
      res.set('Retry-After', String(retryAfterSeconds));
      return sendError(res, message, 429, req.originalUrl, { code: ERROR_CODES.RATE_LIMITED, retryable: true });
    },
  });
}

const loginLimiter = createRateLimiter({
  ...RATE_LIMIT_CONFIG.LOGIN_IP,
  message: 'Too many login attempts from this network. Please try again later.',
  keyGenerator: (req) => normalizeClientIp(req),
});

const loginAccountLimiter = createRateLimiter({
  ...RATE_LIMIT_CONFIG.LOGIN_ACCOUNT,
  skipSuccessfulRequests: true,
  message: 'Too many failed sign-in attempts for this account. Please wait before trying again.',
  keyGenerator: (req) => `${normalizeClientIp(req)}:${String(req.body?.email || '').trim().toLowerCase()}`,
});

const adminApiLimiter = createRateLimiter({
  ...RATE_LIMIT_CONFIG.ADMIN_API,
  message: 'Too many staff requests. Please slow down and try again shortly.',
  keyGenerator: (req) => (req.admin?._id ? `user:${req.admin._id}` : normalizeClientIp(req)),
});

const sensitiveOpLimiter = createRateLimiter({
  ...RATE_LIMIT_CONFIG.SENSITIVE_OP,
  message: 'Too many sensitive administrative requests. Please wait a moment and retry.',
  keyGenerator: (req) => (req.admin?._id ? `user:${req.admin._id}` : normalizeClientIp(req)),
});

const uploadLimiter = createRateLimiter({
  ...RATE_LIMIT_CONFIG.UPLOAD,
  message: 'Too many image uploads. Please wait before uploading again.',
  keyGenerator: (req) => (req.admin?._id ? `user:${req.admin._id}` : normalizeClientIp(req)),
});

const approvalLimiter = createRateLimiter({
  ...RATE_LIMIT_CONFIG.APPROVAL,
  message: 'Too many requests for this Job Sheet link. Please try again later.',
  keyGenerator: (req) => `${normalizeClientIp(req)}:${String(req.params?.token || '').slice(0, 24)}`,
});

const publicReadLimiter = createRateLimiter({
  ...RATE_LIMIT_CONFIG.PUBLIC_READ,
  message: 'Too many requests. Please try again later.',
  keyGenerator: (req) => normalizeClientIp(req),
  extraSkip: (req) => req.path === '/health',
});

function getJwtConfig(env = process.env) {
  const secret = (env.JWT_SECRET || '').trim();
  if (!secret) {
    throw new Error('JWT_SECRET is not configured');
  }
  return {
    secret,
    expiresIn: (env.JWT_EXPIRES_IN || '1h').trim(),
  };
}

function getGuestCookieSigningConfig(env = process.env) {
  const guestSecret = (env.GUEST_COOKIE_SECRET || '').trim();
  const jwtSecret = (env.JWT_SECRET || '').trim();
  const isProd = env.NODE_ENV === 'production';

  if (isProd) {
    if (!guestSecret) {
      throw new Error('GUEST_COOKIE_SECRET must be configured in production');
    }
    if (jwtSecret && guestSecret === jwtSecret) {
      throw new Error('GUEST_COOKIE_SECRET must differ from JWT_SECRET in production');
    }
  }
  return {
    secret: guestSecret || getJwtConfig(env).secret,
    dedicated: Boolean(guestSecret && guestSecret !== jwtSecret),
  };
}

function verifyProductionSecurityConfig(env = process.env) {
  if (env.NODE_ENV === 'production') {
    getJwtConfig(env);
    getGuestCookieSigningConfig(env);
  }
}

module.exports = {
  BODY_LIMITS,
  CMS_BODY_LIMIT_PATHS,
  RATE_LIMIT_CONFIG,
  getAllowedOrigins,
  isOriginAllowed,
  buildCorsOptions,
  normalizeClientIp,
  createRateLimiter,
  loginLimiter,
  loginAccountLimiter,
  adminApiLimiter,
  sensitiveOpLimiter,
  uploadLimiter,
  approvalLimiter,
  publicReadLimiter,
  getJwtConfig,
  getGuestCookieSigningConfig,
  verifyProductionSecurityConfig,
};
