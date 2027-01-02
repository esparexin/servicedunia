import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { CONTENT_STATUS, ROLES } = require('../src/constants');
const DeviceBrand = require('../src/models/deviceBrand.model');
const PublicationAuditLog = require('../src/models/publicationAuditLog.model');
const QuoteCategory = require('../src/models/quoteCategory.model');
const QuoteFormTemplate = require('../src/models/quoteFormTemplate.model');
const QuoteMasterAttribute = require('../src/models/quoteMasterAttribute.model');
const QuoteMasterUnit = require('../src/models/quoteMasterUnit.model');
const QuoteProduct = require('../src/models/quoteProduct.model');
const mediaLifecycle = require('../src/services/mediaLifecycle.service');
const { createProduct, updateProduct } = require('../src/services/quote/quoteProductAdmin.service');
const { deleteProductImage } = require('../src/services/quote/quoteProductNested.service');
const { listPublicQuoteProducts } = require('../src/services/quote/quoteCataloguePublic.service');

const chain = (val) => ({
  select() { return this; },
  sort() { return this; },
  lean: async () => val,
});

test('createProduct and updateProduct allow published products without brand/images while enforcing valid brand refs', async () => {
  const catId = '507f1f77bcf86cd799439041';
  const validBrandId = '507f1f77bcf86cd799439042';
  const missingBrandId = '507f1f77bcf86cd799439043';

  const saved = {
    prodCreate: QuoteProduct.create,
    prodFindOne: QuoteProduct.findOne,
    prodFindById: QuoteProduct.findById,
    brandExists: DeviceBrand.exists,
    brandFindById: DeviceBrand.findById,
    catFind: QuoteCategory.find,
    tplFind: QuoteFormTemplate.find,
    attrFind: QuoteMasterAttribute.find,
    unitFind: QuoteMasterUnit.find,
    auditCreate: PublicationAuditLog.create,
    markMedia: mediaLifecycle.markMediaSaved,
  };

  QuoteProduct.findOne = async () => null;
  QuoteCategory.find = () => chain([{ _id: catId, parentId: null, name: 'Accessories', slug: 'accessories', status: CONTENT_STATUS.PUBLISHED, attributes: [] }]);
  QuoteFormTemplate.find = () => chain([]);
  QuoteMasterAttribute.find = () => chain([]);
  QuoteMasterUnit.find = () => chain([]);
  PublicationAuditLog.create = async () => ({});
  mediaLifecycle.markMediaSaved = async () => {};
  DeviceBrand.exists = async ({ _id }) => String(_id) === validBrandId;
  DeviceBrand.findById = (id) => chain(String(id) === validBrandId ? { _id: validBrandId, name: 'CP Plus', slug: 'cp-plus', aliases: [] } : null);
  QuoteProduct.create = async (payload) => ({
    _id: '507f1f77bcf86cd799439049',
    ...payload,
    discountType: payload.discountType || 'none',
    discountValue: payload.discountValue ?? 0,
    variants: [],
    relationships: [],
    createdAt: new Date(),
    updatedAt: new Date(),
    toObject() { return { ...this }; },
  });

  const actor = { _id: '507f1f77bcf86cd799439001', role: ROLES.SUPER_ADMIN, email: 'sa@test.local' };

  try {
    const genericRes = await createProduct({
      name: 'PVC Box Generic',
      productRole: 'accessory',
      categoryIds: [catId],
      status: CONTENT_STATUS.PUBLISHED,
      images: [],
      specifications: { warranty: '12 months' },
    }, actor);
    assert.equal(genericRes.status, CONTENT_STATUS.PUBLISHED);
    assert.equal(genericRes.brandId, null);
    assert.deepEqual(genericRes.images, []);
    assert.equal(genericRes.specifications.warranty, '1 year');

    const brandedRes = await createProduct({
      name: 'CP Plus Dome Cam',
      productRole: 'main_product',
      brandId: validBrandId,
      categoryIds: [catId],
      status: CONTENT_STATUS.PUBLISHED,
      images: [],
    }, actor);
    assert.equal(brandedRes.brandId, validBrandId);

    await assert.rejects(
      () => createProduct({ name: 'Bad Brand Item', brandId: missingBrandId, status: CONTENT_STATUS.DRAFT, images: [] }, actor),
      /Invalid brand reference/,
    );

    const existingDoc = {
      _id: '507f1f77bcf86cd799439050',
      name: 'SMPS',
      slug: 'smps',
      status: CONTENT_STATUS.PUBLISHED,
      slugLocked: true,
      categoryIds: [catId],
      images: [],
      variants: [],
      relationships: [],
      specifications: {},
      set(k, v) { this[k] = v; },
      async save() { return this; },
      toObject() { return { ...this }; },
    };
    QuoteProduct.findById = async () => existingDoc;
    await assert.rejects(
      () => updateProduct(existingDoc._id, { brandId: missingBrandId }, actor),
      /Invalid brand reference/,
    );
  } finally {
    QuoteProduct.create = saved.prodCreate;
    QuoteProduct.findOne = saved.prodFindOne;
    QuoteProduct.findById = saved.prodFindById;
    DeviceBrand.exists = saved.brandExists;
    DeviceBrand.findById = saved.brandFindById;
    QuoteCategory.find = saved.catFind;
    QuoteFormTemplate.find = saved.tplFind;
    QuoteMasterAttribute.find = saved.attrFind;
    QuoteMasterUnit.find = saved.unitFind;
    PublicationAuditLog.create = saved.auditCreate;
    mediaLifecycle.markMediaSaved = saved.markMedia;
  }
});

test('deleteProductImage permits removing the last image from a PUBLISHED product', async () => {
  const savedFindById = QuoteProduct.findById;
  const savedCleanup = mediaLifecycle.cleanupStaleGalleryAssets;
  const savedCatFind = QuoteCategory.find;
  const savedBrandFindById = DeviceBrand.findById;

  const imgDoc = {
    _id: '507f1f77bcf86cd799439061',
    url: 'https://example.com/old.jpg',
    isPrimary: true,
    deleteOne() {
      prod.images = [];
    },
    toObject() { return { ...this }; },
  };
  const prod = {
    _id: '507f1f77bcf86cd799439060',
    name: 'Dome Cam',
    slug: 'dome-cam',
    status: CONTENT_STATUS.PUBLISHED,
    categoryIds: [],
    images: [imgDoc],
    variants: [],
    relationships: [],
    specifications: {},
    mrpPaise: 0,
    offerPricePaise: 0,
    discountType: 'none',
    discountValue: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    async save() { return this; },
    toObject() { return { ...this }; },
  };
  prod.images.id = (id) => (id === imgDoc._id ? imgDoc : null);
  QuoteProduct.findById = async () => prod;
  QuoteCategory.find = () => chain([]);
  DeviceBrand.findById = () => chain(null);
  mediaLifecycle.cleanupStaleGalleryAssets = async () => {};

  try {
    const updated = await deleteProductImage(prod._id, imgDoc._id, { role: ROLES.SUPER_ADMIN });
    assert.deepEqual(updated.images, []);
  } finally {
    QuoteProduct.findById = savedFindById;
    mediaLifecycle.cleanupStaleGalleryAssets = savedCleanup;
    QuoteCategory.find = savedCatFind;
    DeviceBrand.findById = savedBrandFindById;
  }
});

test('listPublicQuoteProducts surfaces both generic unbranded and branded CCTV accessories cleanly', async () => {
  const catId = '507f1f77bcf86cd799439071';
  const brandId = '507f1f77bcf86cd799439072';
  const saved = {
    catFind: QuoteCategory.find,
    prodFind: QuoteProduct.find,
    prodCount: QuoteProduct.countDocuments,
    brandFind: DeviceBrand.find,
  };
  QuoteCategory.find = () => chain([{ _id: catId, name: 'CCTV Accessories', slug: 'cctv-accessories', parentId: null, status: CONTENT_STATUS.PUBLISHED }]);
  const makeProdChain = (docs) => ({
    sort() { return this; },
    skip() { return this; },
    limit() { return this; },
    lean: async () => docs,
  });
  const docs = [
    {
      _id: '507f1f77bcf86cd799439073', slug: '16ch-smps', name: '16CH SMPS', productRole: 'accessory',
      brandId: null, categoryIds: [catId], specifications: { warranty: '1 year' }, variants: [], images: [],
    },
    {
      _id: '507f1f77bcf86cd799439074', slug: 'cp-plus-smps', name: 'CP Plus 8CH SMPS', productRole: 'accessory',
      brandId, categoryIds: [catId], specifications: { warranty: '2 years' }, variants: [], images: [],
    },
  ];
  QuoteProduct.find = () => makeProdChain(docs);
  QuoteProduct.countDocuments = async () => docs.length;
  DeviceBrand.find = () => chain([{ _id: brandId, name: 'CP Plus', slug: 'cp-plus' }]);

  try {
    const res = await listPublicQuoteProducts({ categorySlug: 'cctv-accessories' });
    assert.equal(res.total, 2);
    assert.equal(res.items[0].brand, null);
    assert.equal(res.items[1].brand.slug, 'cp-plus');
  } finally {
    QuoteCategory.find = saved.catFind;
    QuoteProduct.find = saved.prodFind;
    QuoteProduct.countDocuments = saved.prodCount;
    DeviceBrand.find = saved.brandFind;
  }
});

test('assertHasPublishedCategory and buildQuoteProductSearchOr enforce category reachability and multi-word search', async () => {
  const { assertHasPublishedCategory } = require('../src/services/quote/quoteCatalogueFilters');
  const { buildQuoteProductSearchOr } = require('../src/services/quote/quoteDto');
  const origCatFind = QuoteCategory.find;
  const pubCatId = '507f1f77bcf86cd799439081';
  const draftCatId = '507f1f77bcf86cd799439082';
  QuoteCategory.find = () => chain([{ _id: pubCatId, parentId: null, status: CONTENT_STATUS.PUBLISHED }]);
  try {
    await assertHasPublishedCategory([pubCatId]);
    await assert.rejects(() => assertHasPublishedCategory([draftCatId]), /PUBLISHED category/);
    await assert.rejects(() => assertHasPublishedCategory([]), /PUBLISHED category/);
  } finally {
    QuoteCategory.find = origCatFind;
  }
  const clauses = buildQuoteProductSearchOr('  cp   plus  dome ');
  assert.ok(clauses.some((c) => Array.isArray(c.$and) && c.$and.length === 3));
});
