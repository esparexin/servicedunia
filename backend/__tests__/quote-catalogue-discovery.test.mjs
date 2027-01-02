import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import mongoose from 'mongoose';

const require = createRequire(import.meta.url);

test('listPublicQuoteCategories excludes empty categories, computes unique subtree counts, and includes parent direct products', async () => {
  const QuoteCategory = require('../src/models/quoteCategory.model');
  const QuoteProduct = require('../src/models/quoteProduct.model');
  const { listPublicQuoteCategories } = require('../src/services/quote/quoteCataloguePublic.service');
  const origCatFind = QuoteCategory.find;
  const origProdFind = QuoteProduct.find;

  const rootAcc = new mongoose.Types.ObjectId();
  const childBnc = new mongoose.Types.ObjectId();
  const emptyRoot = new mongoose.Types.ObjectId();
  const draftChildParent = new mongoose.Types.ObjectId();
  const orphanChild = new mongoose.Types.ObjectId();
  const pDirect = new mongoose.Types.ObjectId();
  const pChild = new mongoose.Types.ObjectId();

  QuoteCategory.find = () => ({
    sort: () => ({
      lean: async () => [
        { _id: rootAcc, name: 'CCTV Accessories', slug: 'cctv-accessories', parentId: null, status: 'PUBLISHED' },
        { _id: childBnc, name: 'BNC Connectors', slug: 'bnc-connectors', parentId: rootAcc, status: 'PUBLISHED' },
        { _id: emptyRoot, name: 'Empty Root', slug: 'empty-root', parentId: null, status: 'PUBLISHED' },
        { _id: orphanChild, name: 'Orphan Child', slug: 'orphan-child', parentId: draftChildParent, status: 'PUBLISHED' },
      ],
    }),
  });
  QuoteProduct.find = () => ({
    select: () => ({
      lean: async () => [
        { _id: pDirect, categoryIds: [rootAcc] },
        { _id: pChild, categoryIds: [rootAcc, childBnc] },
      ],
    }),
  });

  try {
    const res = await listPublicQuoteCategories();
    assert.equal(res.total, 2);
    assert.deepEqual(
      res.items.map((c) => ({ slug: c.slug, productCount: c.productCount })),
      [
        { slug: 'cctv-accessories', productCount: 2 },
        { slug: 'bnc-connectors', productCount: 1 },
      ],
    );
  } finally {
    QuoteCategory.find = origCatFind;
    QuoteProduct.find = origProdFind;
  }
});

test('resolvePublicSearchContext + buildFacetAttributes unify search across brands/categories/specs and deduplicate variant facets', async () => {
  const { buildFacetAttributes, buildPublicProductFilter, resolvePublicSearchContext } = require('../src/services/quote/quoteCatalogueFilters');
  const DeviceBrand = require('../src/models/deviceBrand.model');
  const QuoteMasterAttribute = require('../src/models/quoteMasterAttribute.model');
  const origBrandFind = DeviceBrand.find;
  const origAttrFind = QuoteMasterAttribute.find;

  const cpPlusId = new mongoose.Types.ObjectId();
  const rootCatId = new mongoose.Types.ObjectId();
  const domeCatId = new mongoose.Types.ObjectId();
  const resAttrId = new mongoose.Types.ObjectId();
  const depAttrId = new mongoose.Types.ObjectId();

  DeviceBrand.find = () => ({ select: () => ({ lean: async () => [{ _id: cpPlusId }] }) });
  QuoteMasterAttribute.find = () => ({
    select: () => ({
      lean: async () => [
        { slug: 'recorder-compatibility', valueType: 'select', options: [{ value: 'dvr-xvr', label: 'DVR / XVR' }] },
        { slug: 'warranty', valueType: 'text', options: [] },
      ],
    }),
  });

  try {
    const categoryCtx = {
      categories: [
        { id: String(rootCatId), name: 'CCTV Cameras', slug: 'cctv-cameras', parentId: null },
        { id: String(domeCatId), name: 'Dome Cameras', slug: 'dome-cameras', parentId: String(rootCatId) },
      ],
      slugToId: new Map([['cctv-cameras', String(rootCatId)], ['dome-cameras', String(domeCatId)]]),
    };

    const ctx = await resolvePublicSearchContext('cp-plus', categoryCtx);
    assert.deepEqual(ctx.brandIds, [cpPlusId]);
    const built = buildPublicProductFilter({ q: 'cp-plus' }, categoryCtx, null, 'PUBLISHED', ctx);
    assert.equal(built.impossible, false);
    assert.ok(built.filter.$or.some((c) => c.brandId?.$in?.includes(cpPlusId)));

    const catCtx = await resolvePublicSearchContext('Dome', categoryCtx);
    assert.deepEqual(catCtx.categoryIds, [String(domeCatId)]);

    const draftCatId = String(new mongoose.Types.ObjectId());
    const pubCtx = {
      ...categoryCtx,
      categoryMap: new Map(categoryCtx.categories.map((c) => [c.id, c])),
    };
    assert.equal(buildPublicProductFilter({ categoryId: draftCatId }, pubCtx, null, 'PUBLISHED').impossible, true);
    assert.equal(buildPublicProductFilter({ categoryId: String(rootCatId) }, pubCtx, null, 'PUBLISHED').impossible, false);

    const facets = buildFacetAttributes({
      products: [
        {
          specifications: { 'camera-shape': 'dome', resolution: '2mp', 'lens-size': '3-6mm' },
          variants: [{ options: { resolution: '2mp' } }, { options: { resolution: '4mp' } }],
        },
      ],
      attributes: [
        { _id: resAttrId, slug: 'resolution', name: 'Resolution', valueType: 'select', options: [{ value: '2mp', label: '2MP' }, { value: '4mp', label: '4MP' }] },
        { _id: depAttrId, slug: 'lens-size', name: 'Lens Size', valueType: 'select', options: [{ value: '3-6mm', label: '3.6mm' }] },
      ],
      units: [],
      activeSpecs: {},
    });
    assert.equal(facets.length, 2);
    assert.deepEqual(facets[0].values, [{ value: '2mp', label: '2MP', count: 1 }, { value: '4mp', label: '4MP', count: 1 }]);
    assert.equal(facets[1].slug, 'lens-size');
    assert.deepEqual(facets[1].values, [{ value: '3-6mm', label: '3.6mm', count: 1 }]);
  } finally {
    DeviceBrand.find = origBrandFind;
    QuoteMasterAttribute.find = origAttrFind;
  }
});

test('isolated MongoDB discovery E2E: hierarchy, multi-category dedup, search matrix, >24 pagination, and variant null discipline', async (t) => {
  const http = require('node:http');
  const uri = process.env.MONGODB_TEST_URI;
  if (!uri) { t.skip('MONGODB_TEST_URI not set'); return; }
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'unit-test-secret-key-min-32-characters-long';
  try { await mongoose.connect(uri, { serverSelectionTimeoutMS: 800, dbName: 'servicedunia_quote_discovery_e2e' }); }
  catch { t.skip('Isolated MongoDB unreachable'); return; }

  const app = require('../src/app');
  const Admin = require('../src/models/admin.model');
  const DeviceBrand = require('../src/models/deviceBrand.model');
  const QuoteCategory = require('../src/models/quoteCategory.model');
  const QuoteMasterAttribute = require('../src/models/quoteMasterAttribute.model');
  const QuoteProduct = require('../src/models/quoteProduct.model');
  await mongoose.connection.dropDatabase();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}/api`;
  const img = [{ url: 'https://cdn.example.com/p.webp', altText: 'Product', isPrimary: true }];

  try {
    await Admin.create({ email: 'super2@test.local', password: 'SuperAdminPassword!123', role: 'SUPER_ADMIN', isActive: true });
    const token = (await (await fetch(`${baseUrl}/admin/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'super2@test.local', password: 'SuperAdminPassword!123' }),
    })).json()).data.token;
    const authHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

    const brand = await DeviceBrand.create({ name: 'CP Plus', slug: 'cp-plus', aliases: ['cpplus'], deviceTypes: ['CCTV'], publicStatus: 'DRAFT', deskEnabled: true });
    await QuoteMasterAttribute.create([
      { name: 'Resolution', slug: 'resolution', valueType: 'select', isSearchable: true, isFilterable: true, options: [{ value: '2mp', label: '2MP' }, { value: '4mp', label: '4MP' }] },
      { name: 'Warranty', slug: 'warranty', valueType: 'text', isSearchable: true, isFilterable: false },
    ]);

    const [rootAcc, childBnc, , draftRoot] = await QuoteCategory.create([
      { name: 'CCTV Accessories', slug: 'cctv-accessories', status: 'PUBLISHED', parentId: null },
      { name: 'BNC Connectors', slug: 'bnc-connectors', status: 'PUBLISHED', parentId: null },
      { name: 'Empty Category', slug: 'empty-category', status: 'PUBLISHED', parentId: null },
      { name: 'Draft Parent', slug: 'draft-parent', status: 'DRAFT', parentId: null },
    ]);
    await QuoteCategory.updateOne({ _id: childBnc._id }, { $set: { parentId: rootAcc._id } });
    await QuoteCategory.create({ name: 'Orphan Child', slug: 'orphan-child', status: 'PUBLISHED', parentId: draftRoot._id });

    await QuoteProduct.create([
      { name: 'PVC Box', slug: 'pvc-box', categoryIds: [rootAcc._id], specifications: { warranty: '1 year' }, status: 'PUBLISHED', images: [] },
      { name: 'CP Plus Dome Cam', slug: 'cp-plus-dome-cam', brandId: brand._id, categoryIds: [rootAcc._id, childBnc._id], model: 'CP-URC-24', mpn: 'MPN-CP24', specifications: { resolution: '2mp' }, variants: [{ sku: 'SKU-CP-24', options: { resolution: '4mp' } }], status: 'PUBLISHED', images: img },
      { name: 'Draft Hidden Cam', slug: 'draft-hidden-cam', brandId: brand._id, categoryIds: [rootAcc._id], status: 'DRAFT' },
      { name: 'Archived Hidden Cam', slug: 'archived-hidden-cam', brandId: brand._id, categoryIds: [rootAcc._id], status: 'ARCHIVED', images: img },
    ]);
    await QuoteProduct.create(Array.from({ length: 24 }, (_, idx) => ({
      name: `Bulk Cable ${String(idx + 1).padStart(2, '0')}`, slug: `bulk-cable-${idx + 1}`,
      categoryIds: [childBnc._id], status: 'PUBLISHED', images: img,
    })));

    const catRes = await (await fetch(`${baseUrl}/public/quote/categories`)).json();
    assert.deepEqual(catRes.data.items.map((c) => ({ slug: c.slug, count: c.productCount })), [
      { slug: 'bnc-connectors', count: 25 },
      { slug: 'cctv-accessories', count: 26 },
    ]);

    const p1 = await (await fetch(`${baseUrl}/public/quote/products?limit=24&offset=0`)).json();
    const p2 = await (await fetch(`${baseUrl}/public/quote/products?limit=24&offset=24`)).json();
    assert.equal(p1.data.total, 26);
    assert.equal(p1.data.items.length, 24);
    assert.equal(p2.data.items.length, 2);
    assert.equal(new Set([...p1.data.items, ...p2.data.items].map((i) => i.id)).size, 26);

    for (const q of ['CP Plus', 'cp-plus', 'CP-URC-24', 'SKU-CP-24', 'MPN-CP24', '2MP', 'BNC Connectors']) {
      const r = await (await fetch(`${baseUrl}/public/quote/products?q=${encodeURIComponent(q)}`)).json();
      assert.ok(r.data.items.some((i) => i.slug === 'cp-plus-dome-cam'), `Expected match for "${q}"`);
    }
    assert.equal((await (await fetch(`${baseUrl}/public/quote/products?q=12%20months`)).json()).data.items[0]?.slug, 'pvc-box');
    assert.equal((await (await fetch(`${baseUrl}/public/quote/products?q=1%20year`)).json()).data.items[0]?.slug, 'pvc-box');
    assert.equal((await (await fetch(`${baseUrl}/public/quote/products?q=Draft%20Hidden`)).json()).data.total, 0);
    assert.equal((await (await fetch(`${baseUrl}/public/quote/products?q=Archived%20Hidden`)).json()).data.total, 0);
    const facetRes = await (await fetch(`${baseUrl}/public/quote/facets?specs=resolution=4mp`)).json();
    assert.ok(facetRes.data.attributes[0].values.some((v) => v.value === '4mp'));

    const genericCreate = await (await fetch(`${baseUrl}/admin/quote/products`, {
      method: 'POST', headers: authHeaders,
      body: JSON.stringify({ name: 'Generic Accessory No Img', slug: 'generic-no-img', categoryIds: [rootAcc._id], status: 'PUBLISHED', specifications: { warranty: '12 months' }, images: [] }),
    })).json();
    assert.equal(genericCreate.data.status, 'PUBLISHED');
    assert.equal(genericCreate.data.specifications.warranty, '1 year');
    assert.deepEqual(genericCreate.data.images, []);
    assert.equal(genericCreate.data.brandId, null);

    const cpProd = [...p1.data.items, ...p2.data.items].find((i) => i.slug === 'cp-plus-dome-cam');
    const varCreate = await (await fetch(`${baseUrl}/admin/quote/products/${cpProd.id}/variants`, {
      method: 'POST', headers: authHeaders, body: JSON.stringify({ sku: 'SKU-NULL-TEST', mpn: null }),
    })).json();
    assert.equal('mpn' in varCreate.data.variants.find((v) => v.sku === 'SKU-NULL-TEST'), false);
    await fetch(`${baseUrl}/admin/quote/products/${cpProd.id}/status`, {
      method: 'PATCH', headers: authHeaders, body: JSON.stringify({ status: 'ARCHIVED' }),
    });
    assert.equal((await (await fetch(`${baseUrl}/public/quote/products?q=CP-URC-24`)).json()).data.total, 0);
  } finally {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    server.close();
  }
});
