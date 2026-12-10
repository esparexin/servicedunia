import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { ROLES, BOOKING_STATUS, SOURCES } = require('../src/constants/index.js');
const { sendSuccess, sendError } = require('../src/utils/response.js');
const app = require('../src/app.js');

test('backend constants define canonical roles, booking statuses, and sources', () => {
  assert.equal(ROLES.SUPER_ADMIN, 'SUPER_ADMIN');
  assert.equal(ROLES.ADMIN, 'ADMIN');
  assert.equal(BOOKING_STATUS.PENDING, 'pending');
  assert.equal(BOOKING_STATUS.COMPLETED, 'completed');
  assert.equal(SOURCES.WEBSITE, 'website');
});

test('response factories format consistent success and error envelopes', () => {
  const createRes = () => {
    const out = { statusCode: 0, body: null, req: { originalUrl: '/api/test' } };
    out.status = (code) => {
      out.statusCode = code;
      return out;
    };
    out.json = (payload) => {
      out.body = payload;
      return out;
    };
    return out;
  };

  const okRes = createRes();
  sendSuccess(okRes, { ok: true }, 201);
  assert.equal(okRes.statusCode, 201);
  assert.equal(okRes.body.success, true);
  assert.deepEqual(okRes.body.data, { ok: true });

  const errRes = createRes();
  sendError(errRes, 'Bad request', 400);
  assert.equal(errRes.statusCode, 400);
  assert.equal(errRes.body.success, false);
  assert.equal(errRes.body.error, 'Bad request');
});

test('express app exports router middleware stack and enables trust proxy', () => {
  assert.equal(typeof app, 'function');
  assert.ok(app._router || app.router);
  assert.equal(app.get('trust proxy'), 1);
});
