const rateLimit = require('express-rate-limit');
const { ERROR_CODES } = require('@servicedunia/contracts');

const DEFAULT_DEV_ORIGINS = ['http://localhost:3000', 'http://desk.localhost:3000'];
const DEFAULT_PROD_ORIGINS = ['https://servicedunia.com', 'https://desk.servicedunia.com'];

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
];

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

function buildCorsOptions() {
  const allowedOrigins = getAllowedOrigins();
  const allowedSet = new Set(allowedOrigins);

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

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: {
    success: false,
    error: 'Too many login attempts. Please try again after 15 minutes.',
    code: ERROR_CODES.RATE_LIMITED,
    status: 429,
    retryable: true,
  },
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: {
    success: false,
    error: 'Too many requests. Please try again later.',
    code: ERROR_CODES.RATE_LIMITED,
    status: 429,
    retryable: true,
  },
});

const approvalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: {
    success: false,
    error: 'Too many requests for this Job Sheet link. Please try again later.',
    code: ERROR_CODES.RATE_LIMITED,
    status: 429,
    retryable: true,
  },
});

function getJwtConfig() {
  const secret = (process.env.JWT_SECRET || '').trim();
  if (!secret) {
    throw new Error('JWT_SECRET is not configured');
  }
  return {
    secret,
    expiresIn: (process.env.JWT_EXPIRES_IN || '1h').trim(),
  };
}

module.exports = {
  BODY_LIMITS,
  CMS_BODY_LIMIT_PATHS,
  getAllowedOrigins,
  buildCorsOptions,
  loginLimiter,
  apiLimiter,
  approvalLimiter,
  getJwtConfig,
};
