import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Admin = require('../src/models/admin.model.js');
const adminService = require('../src/services/admin.service.js');
const { RATE_LIMIT_CONFIG, createRateLimiter, normalizeClientIp } = require('../src/config/security.js');

test('adminService blocks self-lockout and concurrent last active Super Admin removal', async () => {
  const origFindById = Admin.findById;
  const origCount = Admin.countDocuments;
  const origDel = Admin.findByIdAndDelete;
  const origDb = Admin.db;
  const store = new Map([
    ['sa1', { _id: 'sa1', email: 'sa1@servicedunia.com', role: 'SUPER_ADMIN', isActive: true, save: async function () { store.set('sa1', this); return this; } }],
    ['sa2', { _id: 'sa2', email: 'sa2@servicedunia.com', role: 'SUPER_ADMIN', isActive: true, save: async function () { store.set('sa2', this); return this; } }],
  ]);
  Admin.db = { startSession: null };
  Admin.findById = async (id) => store.get(String(id)) || null;
  Admin.countDocuments = async (filter) => {
    const excludeId = String(filter._id?.$ne || '');
    return [...store.values()].filter((u) => String(u._id) !== excludeId && u.role === 'SUPER_ADMIN' && u.isActive !== false).length;
  };
  Admin.findByIdAndDelete = async (id) => {
    await new Promise((r) => setTimeout(r, 15));
    const doc = store.get(String(id)) || null;
    store.delete(String(id));
    return doc;
  };
  try {
    await assert.rejects(() => adminService.deleteAdmin('sa1', 'sa1'), { message: /cannot delete your own/i });
    await assert.rejects(() => adminService.updateAdmin('sa1', { isActive: false }, 'sa1'), { message: /cannot deactivate your own/i });
    await assert.rejects(() => adminService.updateAdmin('sa1', { role: 'ADMIN' }, 'sa1'), { message: /cannot remove your own/i });

    const [r1, r2] = await Promise.allSettled([
      adminService.deleteAdmin('sa2', 'sa1'),
      adminService.deleteAdmin('sa1', 'sa2'),
    ]);
    assert.equal([r1, r2].filter((r) => r.status === 'fulfilled').length, 1);
    assert.equal([r1, r2].filter((r) => r.status === 'rejected').length, 1);
    assert.equal([...store.values()].filter((u) => u.role === 'SUPER_ADMIN' && u.isActive !== false).length, 1);
  } finally {
    Admin.findById = origFindById;
    Admin.countDocuments = origCount;
    Admin.findByIdAndDelete = origDel;
    Admin.db = origDb;
  }
});

test('centralized rate limiters match approved thresholds and emit 429 with Retry-After', async () => {
  assert.deepEqual(
    {
      loginIp: RATE_LIMIT_CONFIG.LOGIN_IP.max,
      loginAccount: RATE_LIMIT_CONFIG.LOGIN_ACCOUNT.max,
      adminApi: RATE_LIMIT_CONFIG.ADMIN_API.max,
      sensitiveOp: RATE_LIMIT_CONFIG.SENSITIVE_OP.max,
      upload: RATE_LIMIT_CONFIG.UPLOAD.max,
      approval: RATE_LIMIT_CONFIG.APPROVAL.max,
      publicRead: RATE_LIMIT_CONFIG.PUBLIC_READ.max,
    },
    { loginIp: 10, loginAccount: 5, adminApi: 240, sensitiveOp: 30, upload: 15, approval: 60, publicRead: 600 },
  );
  assert.equal(normalizeClientIp({ ip: '::ffff:203.0.113.5' }), '203.0.113.5');

  const limiter = createRateLimiter({ windowMs: 60_000, max: 1, message: 'Rate limited', keyGenerator: (r) => r.ip });
  const headers = {};
  const makeReq = () => ({ ip: '198.51.100.2', originalUrl: '/api/admin/login', headers: { 'x-test-rate-limit': '1' }, app: { get: () => 1 } });
  const makeRes = () => ({
    statusCode: 200,
    body: null,
    headers,
    setHeader(k, v) { headers[k.toLowerCase()] = String(v); },
    set(k, v) { headers[k.toLowerCase()] = String(v); },
    status(c) { this.statusCode = c; return this; },
    json(p) { this.body = p; return this; },
  });

  await new Promise((resolve) => limiter(makeReq(), makeRes(), resolve));
  const blockedRes = makeRes();
  await limiter(makeReq(), blockedRes, () => {});
  assert.equal(blockedRes.statusCode, 429);
  assert.ok(Number(headers['retry-after']) >= 1);
  assert.equal(blockedRes.body.code, 'RATE_LIMITED');
});

test('mapAdminUserDto and loginResultDtoSchema enforce contract symmetry and strip sensitive/null fields', () => {
  const { adminUserDtoSchema, loginResultDtoSchema } = require('@servicedunia/contracts');
  const { mapAdminUserDto, mapPaginatedDto } = require('../src/mappers/content.mapper.js');

  const mapped = mapAdminUserDto({
    _id: 'adm1',
    email: 'staff@servicedunia.com',
    password: '$2a$10$hashedpassword',
    tokenVersion: 3,
    role: 'SUPER_ADMIN',
    isActive: true,
    createdAt: new Date('2027-01-01T00:00:00.000Z'),
    updatedAt: null,
  });

  assert.equal(mapped.email, 'staff@servicedunia.com');
  assert.equal('password' in mapped, false);
  assert.equal('tokenVersion' in mapped, false);
  assert.equal('updatedAt' in mapped, false);

  const paged = mapPaginatedDto(
    {
      items: [{ _id: 'adm1', email: 'staff@servicedunia.com', role: 'ADMIN', password: 'secret' }],
      pagination: { page: 1, limit: 20, total: 1, pages: 1 },
    },
    adminUserDtoSchema,
    mapAdminUserDto,
  );
  assert.equal(paged.items.length, 1);
  assert.equal('password' in paged.items[0], false);

  const parsedLogin = loginResultDtoSchema.parse({
    token: 'jwt-token-value',
    data: { id: 'adm1', email: 'staff@servicedunia.com', role: 'SUPER_ADMIN' },
  });
  assert.equal(parsedLogin.data.role, 'SUPER_ADMIN');
});
