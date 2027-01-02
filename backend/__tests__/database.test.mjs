import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const mongoose = require('mongoose');
const { getDbConfig, connectDB, getDbReadiness } = require('../src/config/db.js');
const { getHealth } = require('../src/controllers/health.controller.js');
const { normalizeSeoFields } = require('../src/models/shared/seo.schema.js');
const Setting = require('../src/models/setting.model.js');
const JobSheet = require('../src/models/jobSheet.model.js');
const { syncDatabaseIndexes } = require('../src/scripts/syncDatabaseIndexes.js');
const settingService = require('../src/services/setting.service.js');

test('getDbConfig validates MONGODB_URI and sets pool/database defaults', () => {
  const prev = { ...process.env };
  try {
    delete process.env.MONGODB_URI;
    assert.throws(() => getDbConfig(), /MONGODB_URI must be configured/);

    process.env.MONGODB_URI = 'http://invalid-uri';
    assert.throws(() => getDbConfig(), /MONGODB_URI must be configured/);

    process.env.MONGODB_URI = 'mongodb://localhost:27017/servicedunia';
    delete process.env.MONGODB_DB_NAME;
    delete process.env.MONGODB_MAX_POOL_SIZE;
    const cfg = getDbConfig();
    assert.equal(cfg.dbName, 'servicedunia');
    assert.equal(cfg.maxPoolSize, 10);
  } finally {
    process.env = prev;
  }
});

test('connectDB reuses existing connected mongoose instance without creating duplicate pools', async () => {
  const desc = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
  const origConnect = mongoose.connect;
  let connectCalls = 0;
  mongoose.connect = async () => {
    connectCalls += 1;
    return { connection: mongoose.connection };
  };
  Object.defineProperty(mongoose.connection, 'readyState', { configurable: true, get: () => 1 });
  try {
    const conn = await connectDB();
    assert.equal(conn, mongoose.connection);
    assert.equal(connectCalls, 0);
  } finally {
    mongoose.connect = origConnect;
    if (desc) Object.defineProperty(mongoose.connection, 'readyState', desc);
    else delete mongoose.connection.readyState;
  }
});

test('public health endpoint reports readiness without exposing sensitive DB details', () => {
  const desc = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
  const makeRes = () => {
    const res = { statusCode: 0, body: null };
    res.status = (c) => ((res.statusCode = c), res);
    res.json = (p) => ((res.body = p), res);
    return res;
  };
  try {
    Object.defineProperty(mongoose.connection, 'readyState', { configurable: true, get: () => 0 });
    const degradedRes = makeRes();
    getHealth({}, degradedRes);
    assert.equal(degradedRes.statusCode, 503);
    assert.equal(degradedRes.body.data.status, 'degraded');
    assert.equal(degradedRes.body.data.ready, false);

    Object.defineProperty(mongoose.connection, 'readyState', { configurable: true, get: () => 1 });
    const okRes = makeRes();
    getHealth({}, okRes);
    assert.equal(okRes.statusCode, 200);
    assert.equal(okRes.body.data.status, 'ok');
    assert.equal(okRes.body.data.ready, true);

    const serialized = JSON.stringify(okRes.body);
    assert.equal(serialized.includes('mongodb'), false);
    assert.equal(serialized.includes('servicedunia'), false);
    assert.equal(getDbReadiness().ready, true);
  } finally {
    if (desc) Object.defineProperty(mongoose.connection, 'readyState', desc);
    else delete mongoose.connection.readyState;
  }
});

test('shared normalizeSeoFields trims, enforces 70/160 bounds, and deduplicates keywords', () => {
  const doc = {
    slug: 'laptop-repair',
    isModified: (field) => field === 'slug',
    seo: { keywords: [' Macherla ', 'macherla', 'Palnadu'] },
  };
  normalizeSeoFields(doc, {
    titleFallback: 'A'.repeat(90),
    descriptionFallback: 'B'.repeat(200),
    canonicalPath: '/services/laptop/laptop-repair',
    syncLegacy: true,
  });
  assert.equal(doc.seo.metaTitle.length, 70);
  assert.equal(doc.seo.metaDescription.length, 160);
  assert.equal(doc.seoTitle.length, 70);
  assert.equal(doc.seoDescription.length, 160);
  assert.deepEqual(doc.seo.keywords, ['macherla', 'palnadu']);
  assert.equal(doc.seo.canonicalUrl, '/services/laptop/laptop-repair');
  const validator = Setting.schema.path('city') ? require('../src/models/shared/seo.schema.js').seoSchema.path('canonicalUrl') : null;
  if (validator) {
    assert.ok(validator.validators.some((v) => v.validator('/services/laptop-repair')));
    assert.ok(validator.validators.some((v) => v.validator('https://www.servicedunia.com/services/laptop-repair')));
    assert.ok(validator.validators.some((v) => !v.validator('https://servicedunia.vercel.app/test')));
    assert.ok(validator.validators.some((v) => !v.validator('https://external.example.com/test')));
  }

  const apexDoc = {
    slug: 'laptop-repair',
    isModified: () => false,
    seo: {
      metaTitle: 'Laptop Repair',
      metaDescription: 'Laptop repair in Macherla.',
      canonicalUrl: 'https://servicedunia.com/services/laptop-repair',
    },
  };
  normalizeSeoFields(apexDoc, {});
  assert.equal(apexDoc.seo.canonicalUrl, 'https://www.servicedunia.com/services/laptop-repair');
});

test('settingService rejects invalid logo types before touching Cloudinary or DB', async () => {
  await assert.rejects(() => settingService.uploadLogo('invalidLogo', Buffer.from('abc')), {
    message: 'Invalid logo type',
  });
});

test('settingService separates public PUBLISHED service areas from DRAFT/ARCHIVED candidates and deduplicates', async () => {
  const origFindOne = Setting.findOne;
  Setting.findOne = async () => ({
    city: 'Macherla',
    district: 'Palnadu',
    serviceAreas: settingService.normalizeServiceAreas([
      { name: 'Macherla', district: 'Palnadu', state: 'Andhra Pradesh', status: 'PUBLISHED', isPrimary: true },
      { name: 'macherla', district: 'Palnadu', state: 'Andhra Pradesh', status: 'DRAFT', isPrimary: false },
      { name: 'Gurazala', district: 'Palnadu', state: 'Andhra Pradesh', status: 'DRAFT', isPrimary: false },
      { name: 'Piduguralla', district: 'Palnadu', state: 'Andhra Pradesh', status: 'ARCHIVED', isPrimary: false },
    ]),
  });

  try {
    const adminSettings = await settingService.getSettings();
    const publicSettings = await settingService.getPublicSettings();
    assert.equal(adminSettings.serviceAreas.length, 3);
    assert.deepEqual(
      publicSettings.serviceAreas.map((a) => a.name),
      ['Macherla'],
    );
  } finally {
    Setting.findOne = origFindOne;
  }
});

test('DEFAULT_SERVICE_AREAS covers Macherla primary PUBLISHED and all verified regional Palnadu/Nagarjuna Sagar DRAFT locations', () => {
  const areas = settingService.DEFAULT_SERVICE_AREAS;
  const published = areas.filter((a) => a.status === 'PUBLISHED');
  assert.deepEqual(
    published.map((a) => a.slug),
    ['macherla'],
  );
  assert.equal(published[0].isPrimary, true);

  const expectedSlugs = [
    'macherla', 'gurazala', 'rentachintala', 'piduguralla', 'veldurthi', 'sirigiripadu',
    'nagarjuna-sagar', 'vijayapuri-south', 'karempudi', 'durgi', 'kambhampadu', 'koppunuru',
    'jammalamadaka', 'pasuvemula', 'rayavaram', 'adigoppula', 'kolagutla', 'mutukuru',
    'goli', 'daida', 'jettipalem', 'paluvai',
  ];
  const slugSet = new Set(areas.map((a) => a.slug));
  for (const slug of expectedSlugs) {
    assert.ok(slugSet.has(slug), `Missing regional location: ${slug}`);
  }
  const vijayapuriSouth = areas.find((a) => a.slug === 'vijayapuri-south');
  assert.equal(vijayapuriSouth.district, 'Palnadu');
  assert.equal(vijayapuriSouth.state, 'Andhra Pradesh');
  assert.ok(/Telangana|Vijayapuri North/i.test(vijayapuriSouth.geoNote));
});

test('Phase 1 security: production autoIndex is disabled, JobSheet access.tokenHash is select:false, and runInTransaction refuses production fallback', async () => {
  const { runInTransaction } = require('../src/config/db.js');

  assert.equal(JobSheet.schema.path('access.tokenHash').options.select, false);

  const prevEnv = process.env.NODE_ENV;
  const origConnect = mongoose.connect;
  const desc = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
  let capturedOpts = null;
  process.env.NODE_ENV = 'production';
  process.env.MONGODB_URI = 'mongodb://localhost:27017/servicedunia';
  Object.defineProperty(mongoose.connection, 'readyState', { configurable: true, get: () => 0 });
  mongoose.connect = async (_uri, opts) => {
    capturedOpts = opts;
    return { connection: mongoose.connection };
  };
  try {
    await connectDB();
    assert.equal(capturedOpts.autoIndex, false);
    await assert.rejects(() => runInTransaction(async () => 'ok'), /Database connection is required/);
    await assert.rejects(() => syncDatabaseIndexes({ apply: true, confirmApply: false }), /confirm-apply/);
  } finally {
    mongoose.connect = origConnect;
    if (desc) Object.defineProperty(mongoose.connection, 'readyState', desc);
    else delete mongoose.connection.readyState;
    process.env.NODE_ENV = prevEnv;
  }
});
