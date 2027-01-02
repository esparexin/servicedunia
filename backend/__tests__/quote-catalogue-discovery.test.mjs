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
    assert.equal(facets.length, 1);
    assert.deepEqual(facets[0].values, [{ value: '2mp', label: '2MP', count: 1 }, { value: '4mp', label: '4MP', count: 1 }]);
  } finally {
    DeviceBrand.find = origBrandFind;
    QuoteMasterAttribute.find = origAttrFind;
  }
});
