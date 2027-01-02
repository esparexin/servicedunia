const {
  collectDescendantCategoryIds,
  filterReachablePublishedCategories,
  getCategoryAncestorChain,
  parseSpecFilters,
  publicCatalogueFacetsResponseSchema,
  publicQuoteBrandListResponseSchema,
  publicQuoteProductListResponseSchema,
  publicQuoteRecommendationListResponseSchema,
  quoteCategoryListResponseSchema,
  resolveCanonicalQuoteBrand,
} = require('@servicedunia/contracts');
const { CONTENT_STATUS } = require('../../constants');
const DeviceBrand = require('../../models/deviceBrand.model');
const QuoteCategory = require('../../models/quoteCategory.model');
const QuoteFormTemplate = require('../../models/quoteFormTemplate.model');
const QuoteMasterAttribute = require('../../models/quoteMasterAttribute.model');
const QuoteMasterUnit = require('../../models/quoteMasterUnit.model');
const QuoteProduct = require('../../models/quoteProduct.model');
const {
  buildFacetAttributes,
  buildPublicProductFilter,
  buildSpecAndClauses,
  resolvePublicSearchContext,
} = require('./quoteCatalogueFilters');
const { toPublicQuoteProductDto, toPublicQuoteRef, toQuoteCategoryDto } = require('./quoteDto');

async function getPublishedCategoryContext() {
  const rawPublished = await QuoteCategory.find({ status: CONTENT_STATUS.PUBLISHED })
    .sort({ displayOrder: 1, name: 1 })
    .lean();
  const categories = filterReachablePublishedCategories(
    rawPublished.map((c) => ({ ...c, id: String(c._id), parentId: c.parentId ? String(c.parentId) : null })),
  );
  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const slugToId = new Map(categories.map((c) => [c.slug, c.id]));
  const publishedIds = categories.map((c) => c.id);
  return { categories, categoryMap, slugToId, publishedIds };
}

async function listPublicQuoteCategories() {
  const { categories, publishedIds } = await getPublishedCategoryContext();
  if (publishedIds.length === 0) return quoteCategoryListResponseSchema.parse({ items: [], total: 0 });
  const products = await QuoteProduct.find({
    status: CONTENT_STATUS.PUBLISHED,
    categoryIds: { $in: publishedIds },
  })
    .select('_id categoryIds')
    .lean();

  const directProductIds = new Map();
  for (const p of products) {
    const pid = String(p._id);
    for (const cid of p.categoryIds || []) {
      const key = String(cid);
      const set = directProductIds.get(key) || new Set();
      set.add(pid);
      directProductIds.set(key, set);
    }
  }

  const items = [];
  for (const cat of categories) {
    const branchIds = collectDescendantCategoryIds(cat.id, categories);
    const uniqueProducts = new Set();
    for (const bid of branchIds) {
      for (const pid of directProductIds.get(bid) || []) uniqueProducts.add(pid);
    }
    if (uniqueProducts.size === 0) continue;
    items.push(toQuoteCategoryDto({ ...cat, productCount: uniqueProducts.size }));
  }
  return quoteCategoryListResponseSchema.parse({ items, total: items.length });
}

async function listPublicQuoteBrands() {
  const { publishedIds } = await getPublishedCategoryContext();
  if (publishedIds.length === 0) return publicQuoteBrandListResponseSchema.parse({ items: [], total: 0 });
  const brandIds = await QuoteProduct.distinct('brandId', {
    status: CONTENT_STATUS.PUBLISHED,
    isDeleted: false,
    brandId: { $ne: null },
    categoryIds: { $in: publishedIds },
  });
  const brands = brandIds.length > 0 ? await DeviceBrand.find({ _id: { $in: brandIds } }).sort({ name: 1 }).lean() : [];
  const items = brands.map(toPublicQuoteRef);
  return publicQuoteBrandListResponseSchema.parse({ items, total: items.length });
}

async function resolveBrandFilter(query) {
  if (query.brandId) return query.brandId;
  const rawBrandSlug = query.brandSlug || query.brand;
  if (!rawBrandSlug) return null;
  const normalized = rawBrandSlug.trim().toLowerCase();
  const canonical = resolveCanonicalQuoteBrand(normalized);
  const slug =
    canonical.status === 'canonical' || canonical.status === 'alias' ? canonical.brand.slug : normalized;
  const brand = await DeviceBrand.findOne({ $or: [{ slug }, { aliases: normalized }] }).select('_id').lean();
  return brand ? brand._id : 'MISSING';
}

async function listPublicQuoteProducts(query) {
  const categoryCtx = await getPublishedCategoryContext();
  const [brandFilter, searchContext] = await Promise.all([
    resolveBrandFilter(query),
    resolvePublicSearchContext(query.q, categoryCtx),
  ]);
  if (brandFilter === 'MISSING') return publicQuoteProductListResponseSchema.parse({ items: [], total: 0 });
  const built = buildPublicProductFilter(query, categoryCtx, brandFilter, CONTENT_STATUS.PUBLISHED, searchContext);
  if (built.impossible) return publicQuoteProductListResponseSchema.parse({ items: [], total: 0 });

  const sortOrder =
    query.sort === 'newest'
      ? { createdAt: -1, name: 1 }
      : query.sort === 'name_desc'
        ? { name: -1, _id: 1 }
        : { name: 1, _id: 1 };
  const specClauses = buildSpecAndClauses(parseSpecFilters(query.specs));
  const filter = specClauses.length > 0 ? { ...built.filter, $and: specClauses } : built.filter;
  const limit = Math.min(Number(query.limit) || 24, 100);
  const offset = Math.max(Number(query.offset) || 0, 0);

  const [paged, total] = await Promise.all([
    QuoteProduct.find(filter).sort(sortOrder).skip(offset).limit(limit).lean(),
    QuoteProduct.countDocuments(filter),
  ]);
  const brandIds = Array.from(new Set(paged.map((p) => p.brandId).filter(Boolean)));
  const brands = brandIds.length > 0 ? await DeviceBrand.find({ _id: { $in: brandIds } }).lean() : [];
  const brandMap = new Map(brands.map((b) => [String(b._id), b]));

  return publicQuoteProductListResponseSchema.parse({
    items: paged.map((doc) => toPublicQuoteProductDto(doc, categoryCtx.categoryMap, brandMap)),
    total,
  });
}

async function getPublicQuoteProductBySlug(slug) {
  const categoryCtx = await getPublishedCategoryContext();
  if (categoryCtx.publishedIds.length === 0) return null;
  const doc = await QuoteProduct.findOne({
    slug: String(slug || '').trim().toLowerCase(),
    status: CONTENT_STATUS.PUBLISHED,
    categoryIds: { $in: categoryCtx.publishedIds },
  }).lean();
  if (!doc) return null;
  const brand = doc.brandId ? await DeviceBrand.findById(doc.brandId).lean() : null;
  const brandMap = brand ? new Map([[String(brand._id), brand]]) : new Map();
  return toPublicQuoteProductDto(doc, categoryCtx.categoryMap, brandMap);
}

async function listPublicQuoteRecommendations(productIdOrSlug) {
  const categoryCtx = await getPublishedCategoryContext();
  if (categoryCtx.publishedIds.length === 0) return publicQuoteRecommendationListResponseSchema.parse([]);
  const isObjectId = /^[a-f0-9]{24}$/i.test(String(productIdOrSlug || ''));
  const source = await QuoteProduct.findOne({
    ...(isObjectId ? { _id: productIdOrSlug } : { slug: String(productIdOrSlug || '').toLowerCase() }),
    status: CONTENT_STATUS.PUBLISHED,
    categoryIds: { $in: categoryCtx.publishedIds },
  }).lean();
  if (!source) return publicQuoteRecommendationListResponseSchema.parse([]);
  const confirmed = (source.relationships || []).filter((r) => r.confirmedByAdmin !== false);
  if (confirmed.length === 0) return publicQuoteRecommendationListResponseSchema.parse([]);
  const targets = await QuoteProduct.find({
    _id: { $in: confirmed.map((r) => r.targetProductId) },
    status: CONTENT_STATUS.PUBLISHED,
    categoryIds: { $in: categoryCtx.publishedIds },
  }).lean();
  const brandIds = Array.from(new Set(targets.map((t) => t.brandId).filter(Boolean)));
  const brands = brandIds.length > 0 ? await DeviceBrand.find({ _id: { $in: brandIds } }).lean() : [];
  const brandMap = new Map(brands.map((b) => [String(b._id), b]));
  const targetMap = new Map(targets.map((t) => [String(t._id), t]));
  return publicQuoteRecommendationListResponseSchema.parse(
    confirmed
      .map((rel) => {
        const target = targetMap.get(String(rel.targetProductId));
        if (!target) return null;
        return {
          relationshipType: rel.relationshipType,
          ...(rel.notes ? { notes: rel.notes } : {}),
          product: toPublicQuoteProductDto(target, categoryCtx.categoryMap, brandMap),
        };
      })
      .filter(Boolean),
  );
}

async function getPublicQuoteFacets(query) {
  const categoryCtx = await getPublishedCategoryContext();
  const [brandFilter, searchContext] = await Promise.all([
    resolveBrandFilter(query),
    resolvePublicSearchContext(query.q, categoryCtx),
  ]);
  if (brandFilter === 'MISSING') return publicCatalogueFacetsResponseSchema.parse({ attributes: [] });
  const built = buildPublicProductFilter(query, categoryCtx, brandFilter, CONTENT_STATUS.PUBLISHED, searchContext);
  if (built.impossible) return publicCatalogueFacetsResponseSchema.parse({ attributes: [] });

  const activeSpecs = parseSpecFilters(query.specs);
  const rawCatSlug = query.categorySlug || query.category;
  const targetCatId = query.categoryId || (rawCatSlug ? categoryCtx.slugToId.get(rawCatSlug.toLowerCase()) : null);
  const branchIds = targetCatId
    ? getCategoryAncestorChain(String(targetCatId), categoryCtx.categories).map((c) => c.id)
    : [];

  const [products, attributes, units, templates] = await Promise.all([
    QuoteProduct.find(built.filter).select('specifications variants.options').lean(),
    QuoteMasterAttribute.find({ isFilterable: { $ne: false } }).lean(),
    QuoteMasterUnit.find().lean(),
    branchIds.length > 0
      ? QuoteFormTemplate.find({ isActive: true, assignedCategoryIds: { $in: branchIds } })
          .select('fields.attributeId fields.labelOverride fields.unitIdOverride fields.optionsOverride')
          .lean()
      : Promise.resolve([]),
  ]);

  const fieldOverrides = new Map();
  for (const tpl of templates) {
    for (const f of tpl.fields || []) {
      if (f.labelOverride || f.unitIdOverride || f.optionsOverride) {
        fieldOverrides.set(String(f.attributeId), f);
      }
    }
  }
  const facetAttributes = buildFacetAttributes({ products, attributes, units, activeSpecs, fieldOverrides });
  return publicCatalogueFacetsResponseSchema.parse({ attributes: facetAttributes });
}

module.exports = {
  getPublicQuoteFacets,
  getPublicQuoteProductBySlug,
  listPublicQuoteBrands,
  listPublicQuoteCategories,
  listPublicQuoteProducts,
  listPublicQuoteRecommendations,
};
