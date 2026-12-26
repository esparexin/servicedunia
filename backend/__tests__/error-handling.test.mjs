import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const { ERROR_CODES, apiErrorSchema } = require('@servicedunia/contracts');
const errorHandler = require('../src/middlewares/error.middleware.js');
const validate = require('../src/middlewares/validate.middleware.js');
const { protect } = require('../src/middlewares/auth.middleware.js');
const { BODY_LIMITS, CMS_BODY_LIMIT_PATHS } = require('../src/config/security.js');
const { sendError } = require('../src/utils/response.js');

function createMockRes(req = { originalUrl: '/api/test', requestId: 'req-001', method: 'POST' }) {
  const res = { statusCode: 200, body: null, req };
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (payload) => {
    res.body = payload;
    return res;
  };
  return res;
}

test('errorHandler sanitizes 500 internal errors and maps DB/Multer/VersionError/CastError safely', () => {
  const origConsoleError = console.error;
  console.error = () => {};
  try {
    const req = { originalUrl: '/api/admin/job-sheets/123', requestId: 'req-500', method: 'PATCH' };

    const res500 = createMockRes(req);
    errorHandler(new Error('INTERNAL_DB_CONNECTION_STRING_LEAK'), req, res500, () => {});
    assert.equal(res500.statusCode, 500);
    assert.equal(res500.body.code, ERROR_CODES.INTERNAL_ERROR);
    assert.ok(!res500.body.error.includes('INTERNAL_DB_CONNECTION_STRING_LEAK'));
    assert.equal(apiErrorSchema.safeParse(res500.body).success, true);

    const resNet = createMockRes(req);
    const dbErr = Object.assign(new Error('Socket timeout'), { name: 'MongoNetworkError' });
    errorHandler(dbErr, req, resNet, () => {});
    assert.equal(resNet.statusCode, 503);
    assert.equal(resNet.body.code, ERROR_CODES.SERVICE_UNAVAILABLE);
    assert.equal(resNet.body.retryable, true);

    const resBuf = createMockRes(req);
    const bufErr = Object.assign(new Error('Operation `categories.find()` buffering timed out after 10000ms'), { name: 'MongooseError' });
    errorHandler(bufErr, req, resBuf, () => {});
    assert.equal(resBuf.statusCode, 503);
    assert.equal(resBuf.body.code, ERROR_CODES.SERVICE_UNAVAILABLE);

    const resUnrelatedMongoose = createMockRes(req);
    const otherMongooseErr = Object.assign(new Error('Schema path invalid'), { name: 'MongooseError' });
    errorHandler(otherMongooseErr, req, resUnrelatedMongoose, () => {});
    assert.equal(resUnrelatedMongoose.statusCode, 500);
    assert.equal(resUnrelatedMongoose.body.code, ERROR_CODES.INTERNAL_ERROR);

    const resDup = createMockRes(req);
    errorHandler({ code: 11000, keyPattern: { email: 1 }, message: 'E11000 duplicate key' }, req, resDup, () => {});
    assert.equal(resDup.statusCode, 409);
    assert.equal(resDup.body.code, ERROR_CODES.CONFLICT);
    assert.equal(resDup.body.fieldErrors.email, 'This value is already in use');

    const resVer = createMockRes(req);
    errorHandler({ name: 'VersionError', message: 'No matching document found' }, req, resVer, () => {});
    assert.equal(resVer.statusCode, 409);
    assert.equal(resVer.body.code, ERROR_CODES.CONFLICT);

    const resCast = createMockRes(req);
    errorHandler({ name: 'CastError', value: 'bad-id-leak' }, req, resCast, () => {});
    assert.equal(resCast.statusCode, 404);
    assert.ok(!resCast.body.error.includes('bad-id-leak'));

    const resMulter = createMockRes(req);
    errorHandler({ name: 'MulterError', code: 'LIMIT_FILE_SIZE' }, req, resMulter, () => {});
    assert.equal(resMulter.statusCode, 413);
    assert.equal(resMulter.body.code, ERROR_CODES.PAYLOAD_TOO_LARGE);

    const resLarge = createMockRes(req);
    errorHandler({ type: 'entity.too.large' }, req, resLarge, () => {});
    assert.equal(resLarge.statusCode, 413);
    assert.equal(resLarge.body.code, ERROR_CODES.PAYLOAD_TOO_LARGE);
  } finally {
    console.error = origConsoleError;
  }
});

test('validate middleware returns structured fieldErrors alongside message', () => {
  const schema = z.object({
    email: z.string().email('Valid email required'),
    amount: z.number().positive('Amount must be positive'),
  });
  const mw = validate(schema);
  const req = { body: { email: 'bad', amount: -5 }, originalUrl: '/api/admin/payments', requestId: 'req-val' };
  const res = createMockRes(req);

  mw(req, res, () => {});
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.code, ERROR_CODES.VALIDATION_ERROR);
  assert.equal(res.body.fieldErrors.email, 'Valid email required');
  assert.equal(res.body.fieldErrors.amount, 'Amount must be positive');
  assert.equal(apiErrorSchema.safeParse(res.body).success, true);
});

test('protect middleware returns clear session-expired message on TokenExpiredError', async () => {
  const prevSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-secret-key';
  try {
    const expiredToken = jwt.sign({ id: 'adm1' }, process.env.JWT_SECRET, { expiresIn: -10 });
    const req = { headers: { authorization: `Bearer ${expiredToken}` }, originalUrl: '/api/admin/job-sheets' };
    const res = createMockRes(req);
    let nextCalled = false;
    await protect(req, res, () => {
      nextCalled = true;
    });
    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 401);
    assert.equal(res.body.code, ERROR_CODES.UNAUTHORIZED);
    assert.match(res.body.error, /expired/i);
  } finally {
    if (prevSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = prevSecret;
  }
});

test('centralized body limits apply 64kb only to CMS/Settings routes while keeping 10kb default', () => {
  assert.equal(BODY_LIMITS.DEFAULT, '10kb');
  assert.equal(BODY_LIMITS.CMS_CONTENT, '64kb');
  assert.ok(CMS_BODY_LIMIT_PATHS.includes('/api/admin/blog'));
  assert.ok(CMS_BODY_LIMIT_PATHS.includes('/api/admin/services'));
  assert.ok(CMS_BODY_LIMIT_PATHS.includes('/api/admin/settings'));

  const res = createMockRes({ originalUrl: '/api/public/test', requestId: 'req-99' });
  sendError(res, 'Not found', 404);
  assert.equal(res.body.requestId, 'req-99');
  assert.equal(res.body.code, ERROR_CODES.NOT_FOUND);
});
