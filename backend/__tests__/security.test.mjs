import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { z } = require('zod');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const validate = require('../src/middlewares/validate.middleware.js');
const {
  getAllowedOrigins,
  buildCorsOptions,
  getJwtConfig,
} = require('../src/config/security.js');
const { validateUploadedImageBuffer, MAX_FILE_SIZE_BYTES } = require('../src/middlewares/upload.middleware.js');
const Category = require('../src/models/category.model.js');
const Service = require('../src/models/service.model.js');
const Admin = require('../src/models/admin.model.js');
const serviceService = require('../src/services/service.service.js');
const authService = require('../src/services/auth.service.js');
const { protect } = require('../src/middlewares/auth.middleware.js');
const publicRoutes = require('../src/routes/public.routes.js');

function mockRes() {
  const res = { statusCode: 200, body: null };
  res.status = (c) => ((res.statusCode = c), res);
  res.json = (p) => ((res.body = p), res);
  return res;
}

test('validate middleware extracts Zod v4 issues and passes sanitized data', () => {
  const schema = z.object({ name: z.string().trim().min(2) });
  const mw = validate(schema);

  const badReq = { body: { name: ' ' }, originalUrl: '/api/test' };
  const badRes = mockRes();
  let nextCalled = false;
  mw(badReq, badRes, () => { nextCalled = true; });
  assert.equal(nextCalled, false);
  assert.equal(badRes.statusCode, 400);
  assert.match(badRes.body.error, /name -/);

  const goodReq = { body: { name: '  ServiceDunia  ', extra: 'ignored' }, originalUrl: '/api/test' };
  const goodRes = mockRes();
  mw(goodReq, goodRes, () => { nextCalled = true; });
  assert.equal(nextCalled, true);
  assert.deepEqual(goodReq.body, { name: 'ServiceDunia' });
});

test('CORS_ORIGINS rejects wildcard and unauthorized origins while honoring env allowlist', () => {
  const prevEnv = { ...process.env };
  try {
    delete process.env.CORS_ORIGINS;
    process.env.NODE_ENV = 'development';
    assert.deepEqual(getAllowedOrigins(), ['http://localhost:3000', 'http://desk.localhost:3000']);

    process.env.NODE_ENV = 'production';
    assert.deepEqual(getAllowedOrigins(), ['https://www.servicedunia.com', 'https://desk.servicedunia.com']);

    const defaultProdCors = buildCorsOptions();
    defaultProdCors.origin('https://www.servicedunia.com', (err, ok) => {
      assert.equal(err, null);
      assert.equal(ok, true);
    });
    defaultProdCors.origin('https://servicedunia.vercel.app', (err) => {
      assert.equal(err.status, 403);
    });

    process.env.CORS_ORIGINS = '*';
    assert.throws(() => getAllowedOrigins(), /prohibited/);

    process.env.CORS_ORIGINS = 'https://www.servicedunia.com,https://desk.servicedunia.com';
    const opts = buildCorsOptions();
    opts.origin('https://www.servicedunia.com', (err, ok) => {
      assert.equal(err, null);
      assert.equal(ok, true);
    });
    opts.origin('https://evil.example', (err) => {
      assert.equal(err.status, 403);
    });

    process.env.NODE_ENV = 'development';
    process.env.CORS_ORIGINS = 'http://localhost:3000';
    const devCors = buildCorsOptions();
    devCors.origin('http://127.0.0.1:3000', (err, ok) => {
      assert.equal(err, null);
      assert.equal(ok, true);
    });
    devCors.origin('https://evil.example', (err) => {
      assert.equal(err.status, 403);
    });

    process.env.NODE_ENV = 'production';
    process.env.CORS_ORIGINS = 'http://localhost:3000';
    const prodLoopbackCors = buildCorsOptions();
    prodLoopbackCors.origin('http://127.0.0.1:3000', (err) => {
      assert.equal(err.status, 403);
    });
  } finally {
    process.env = prevEnv;
  }
});

test('upload validation accepts genuine PNG magic bytes and rejects spoofed/oversized buffers', () => {
  const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
  assert.equal(validateUploadedImageBuffer({ buffer: validPng, mimetype: 'image/png', size: validPng.length }), 'png');

  const spoofedHtml = Buffer.from('<html><script>alert(1)</script></html>');
  assert.throws(
    () => validateUploadedImageBuffer({ buffer: spoofedHtml, mimetype: 'image/png', size: spoofedHtml.length }),
    /Invalid or spoofed image/,
  );

  assert.throws(
    () => validateUploadedImageBuffer({ buffer: validPng, mimetype: 'image/png', size: MAX_FILE_SIZE_BYTES + 1 }),
    /exceeds 5MB/,
  );
});

test('listPublic whitelists query filters and blocks injection of status/isDeleted', async () => {
  let capturedFilter = null;
  const origCatFind = Category.find;
  const origFind = Service.find;
  Category.find = () => ({ select: async () => [{ _id: '507f1f77bcf86cd799439011' }] });
  Service.find = (filter) => {
    capturedFilter = filter;
    return { populate: () => ({ select: async () => [] }) };
  };
  try {
    await serviceService.listPublic({
      status: 'DRAFT',
      isActive: 'false',
      isDeleted: 'true',
      $where: '1==1',
      isPopular: 'true',
      category: '507f1f77bcf86cd799439011',
    });
    assert.deepEqual(capturedFilter, {
      status: 'PUBLISHED',
      isDeleted: false,
      isPopular: true,
      category: '507f1f77bcf86cd799439011',
    });
  } finally {
    Category.find = origCatFind;
    Service.find = origFind;
  }
});

test('auth login and protect middleware reject inactive admins and require JWT_SECRET', async () => {
  const prevSecret = process.env.JWT_SECRET;
  const origFindOne = Admin.findOne;
  const origFindById = Admin.findById;
  try {
    process.env.JWT_SECRET = 'test-secret-key-for-unit-tests';
    assert.equal(getJwtConfig().secret, 'test-secret-key-for-unit-tests');

    const pwHash = await bcrypt.hash('ValidPass123!', 10);
    Admin.findOne = () => ({
      select: async () => ({ _id: 'adm1', email: 'a@b.com', role: 'ADMIN', isActive: false, password: pwHash }),
    });
    await assert.rejects(() => authService.login('a@b.com', 'ValidPass123!'), { message: 'Admin account is inactive' });

    const token = jwt.sign({ id: 'adm1', tv: 0 }, process.env.JWT_SECRET);
    Admin.findById = async () => ({ _id: 'adm1', email: 'a@b.com', role: 'ADMIN', isActive: false, tokenVersion: 0 });
    const req = { headers: { authorization: `Bearer ${token}` }, originalUrl: '/api/admin/services' };
    const res = mockRes();
    let passed = false;
    await protect(req, res, () => { passed = true; });
    assert.equal(passed, false);
    assert.equal(res.statusCode, 403);

    // Revoked tokenVersion or missing tv must return 401
    Admin.findById = async () => ({ _id: 'adm1', email: 'a@b.com', role: 'ADMIN', isActive: true, tokenVersion: 1 });
    const revokedRes = mockRes();
    await protect(req, revokedRes, () => { passed = true; });
    assert.equal(revokedRes.statusCode, 401);

    const legacyToken = jwt.sign({ id: 'adm1' }, process.env.JWT_SECRET);
    Admin.findById = async () => ({ _id: 'adm1', email: 'a@b.com', role: 'ADMIN', isActive: true, tokenVersion: 0 });
    const legacyRes = mockRes();
    await protect({ headers: { authorization: `Bearer ${legacyToken}` }, originalUrl: '/api/admin/services' }, legacyRes, () => {
      passed = true;
    });
    assert.equal(legacyRes.statusCode, 401);

    // logout increments tokenVersion atomically
    let incUpdate = null;
    const origUpdate = Admin.findByIdAndUpdate;
    Admin.findByIdAndUpdate = async (id, update) => {
      incUpdate = { id, update };
      return { _id: id };
    };
    try {
      await authService.logout('adm1');
      assert.deepEqual(incUpdate, { id: 'adm1', update: { $inc: { tokenVersion: 1 } } });
    } finally {
      Admin.findByIdAndUpdate = origUpdate;
    }
  } finally {
    Admin.findOne = origFindOne;
    Admin.findById = origFindById;
    if (prevSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = prevSecret;
  }
});

test('public booking POST route is retired', () => {
  const postPaths = publicRoutes.stack
    .filter((layer) => layer.route && layer.route.methods.post)
    .map((layer) => layer.route.path);
  assert.ok(!postPaths.some((p) => String(p).includes('booking')));
  assert.deepEqual(postPaths, ['/jobsheets/:token/approval/confirm']);
});
