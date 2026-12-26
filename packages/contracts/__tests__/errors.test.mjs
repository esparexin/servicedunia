import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import * as esm from '../dist/esm/index.js';

const require = createRequire(import.meta.url);
const cjs = require('../dist/cjs/index.js');

test('CJS and ESM builds expose expanded ERROR_CODES and error helpers', () => {
  assert.deepEqual(cjs.ERROR_CODES, esm.ERROR_CODES);
  assert.equal(esm.ERROR_CODES.CONFLICT, 'CONFLICT');
  assert.equal(esm.ERROR_CODES.LINK_EXPIRED, 'LINK_EXPIRED');
  assert.equal(esm.ERROR_CODES.PAYLOAD_TOO_LARGE, 'PAYLOAD_TOO_LARGE');
  assert.equal(esm.ERROR_CODES.UNPROCESSABLE_ENTITY, 'UNPROCESSABLE_ENTITY');
  assert.equal(esm.ERROR_CODES.BAD_GATEWAY, 'BAD_GATEWAY');
  assert.equal(esm.ERROR_CODES.SERVICE_UNAVAILABLE, 'SERVICE_UNAVAILABLE');
  assert.equal(esm.ERROR_CODES.GATEWAY_TIMEOUT, 'GATEWAY_TIMEOUT');
  assert.equal(esm.ERROR_CODES.NETWORK_ERROR, 'NETWORK_ERROR');
  assert.equal(esm.ERROR_CODES.TIMEOUT, 'TIMEOUT');
  assert.equal(esm.ERROR_CODES.REQUEST_CANCELLED, 'REQUEST_CANCELLED');
});

test('apiErrorSchema and createApiSuccessSchema validate normalized response envelopes', () => {
  const validErr = esm.apiErrorSchema.safeParse({
    success: false,
    error: 'Invalid phone number',
    code: 'VALIDATION_ERROR',
    status: 400,
    path: '/api/admin/customers',
    fieldErrors: { phone: 'Enter a valid mobile number' },
    retryable: false,
    requestId: 'req-123',
  });
  assert.equal(validErr.success, true);

  const invalidErr = esm.apiErrorSchema.safeParse({
    success: false,
    error: '',
    code: 'UNKNOWN_CODE',
  });
  assert.equal(invalidErr.success, false);

  const successSchema = esm.createApiSuccessSchema(esm.loginSchema);
  assert.equal(
    successSchema.safeParse({
      success: true,
      data: { email: 'staff@servicedunia.com', password: 'secret' },
      status: 200,
    }).success,
    true,
  );
});

test('statusToErrorCode and resolveErrorDescriptor return bilingual public/jobsheet copy and English staff copy', () => {
  assert.equal(esm.statusToErrorCode(409), 'CONFLICT');
  assert.equal(esm.statusToErrorCode(410), 'LINK_EXPIRED');
  assert.equal(esm.statusToErrorCode(413), 'PAYLOAD_TOO_LARGE');
  assert.equal(esm.statusToErrorCode(504), 'GATEWAY_TIMEOUT');
  assert.equal(esm.statusToErrorCode(521), 'SERVICE_UNAVAILABLE');
  assert.equal(esm.statusToErrorCode(522), 'GATEWAY_TIMEOUT');
  assert.equal(esm.statusToErrorCode(524), 'GATEWAY_TIMEOUT');
  assert.equal(esm.statusToErrorCode(0), 'NETWORK_ERROR');

  const digest = esm.formatErrorDigest(503, 'SERVICE_UNAVAILABLE');
  assert.equal(digest, 'SD_ERR:503:SERVICE_UNAVAILABLE');
  assert.deepEqual(esm.parseErrorDigest(digest), { status: 503, code: 'SERVICE_UNAVAILABLE' });
  assert.equal(esm.parseErrorDigest('invalid-digest'), null);
  assert.deepEqual(esm.resolveBoundaryError({ digest }), { status: 503, code: 'SERVICE_UNAVAILABLE' });
  assert.deepEqual(esm.resolveBoundaryError({ digest: 'opaque-next-digest' }), { status: 500, code: 'INTERNAL_ERROR' });

  assert.equal(esm.isRetryableErrorCode('SERVICE_UNAVAILABLE'), true);
  assert.equal(esm.isRetryableErrorCode('VALIDATION_ERROR'), false);

  const pub500 = esm.resolveErrorDescriptor('INTERNAL_ERROR', 'public', 'MongoError: sensitive detail', 500);
  assert.equal(pub500.title, 'Temporary System Issue');
  assert.ok(pub500.titleTe && pub500.messageTe);
  assert.ok(!pub500.message.includes('MongoError'), 'Public 500 descriptor must sanitize internal message');

  const jobsheet503 = esm.resolveErrorDescriptor('SERVICE_UNAVAILABLE', 'jobsheet', 'Raw DB error', 503);
  assert.ok(!jobsheet503.message.includes('WhatsApp'), 'JobSheet English copy should not mention WhatsApp');
  assert.ok(!jobsheet503.messageTe.includes('WhatsApp'), 'JobSheet Telugu copy should direct to phone support instead of WhatsApp');

  const jobsheet410 = esm.resolveErrorDescriptor('LINK_EXPIRED', 'jobsheet', 'Link expired', 410);
  assert.equal(jobsheet410.status, 410);
  assert.ok(jobsheet410.titleTe && jobsheet410.messageTe);

  const staff403 = esm.resolveErrorDescriptor('FORBIDDEN', 'staff', 'Only Super Admin may reverse payment', 403);
  assert.equal(staff403.title, 'Permission Required');
  assert.equal(staff403.message, 'Only Super Admin may reverse payment');
  assert.equal(staff403.titleTe, undefined);
});
