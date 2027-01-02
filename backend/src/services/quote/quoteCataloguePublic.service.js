const {
  collectDescendantCategoryIds,
  filterReachablePublishedCategories,
  formatSpecificationLabel,
  formatSpecificationValue,
  parseSpecFilters,
  publicCatalogueFacetsResponseSchema,
  publicQuoteBrandListResponseSchema,
  publicQuoteProductListResponseSchema,
  publicQuoteRecommendationListResponseSchema,
  quoteCategoryListResponseSchema,
} = require('@servicedunia/contracts');
const { CONTENT_STATUS } = require('../../constants');
const DeviceBrand = require('../../models/deviceBrand.model');
const QuoteCategory = require('../../models/quoteCategory.model');
const QuoteMasterAttribute = require('../../models/quoteMasterAttribute.model');
const QuoteMasterUnit = require('../../models/quoteMasterUnit.model');
const QuoteProduct = require('../../models/quoteProduct.model');
const { buildPublicProductFilter, buildSpecAndClauses, matchesSpecMap } = require('./quoteCatalogueFilters');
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
  const brand = await DeviceBrand.findOne({ slug: rawBrandSlug.toLowerCase() }).select('_id').lean();
  return brand ? brand._id : 'MISSING';
}

async function listPublicQuoteProducts(query) {
  const categoryCtx = await getPublishedCategoryContext();
  const brandFilter = await resolveBrandFilter(query);
  if (brandFilter === 'MISSING') return publicQuoteProductListResponseSchema.parse({ items: [], total: 0 });
  const built = buildPublicProductFilter(query, categoryCtx, brandFilter, CONTENT_STATUS.PUBLISHED);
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
  const brandFilter = await resolveBrandFilter(query);
  if (brandFilter === 'MISSING') return publicCatalogueFacetsResponseSchema.parse({ attributes: [] });
  const built = buildPublicProductFilter(query, categoryCtx, brandFilter, CONTENT_STATUS.PUBLISHED);
  if (built.impossible) return publicCatalogueFacetsResponseSchema.parse({ attributes: [] });

  const activeSpecs = parseSpecFilters(query.specs);
  const products = await QuoteProduct.find(built.filter).select('specifications variants.options').lean();
  const [attributes, units] = await Promise.all([
    QuoteMasterAttribute.find({ isFilterable: { $ne: false } }).lean(),
    QuoteMasterUnit.find().lean(),
  ]);
  const unitById = new Map(units.map((u) => [String(u._id), u.symbol]));
  const attrBySlug = new Map(attributes.map((a) => [a.slug, a]));
  const facetAttributes = [];
  let sortOrder = 0;
  for (const attr of attributes) {
    const counts = new Map();
    const others = Object.fromEntries(Object.entries(activeSpecs).filter(([k]) => k !== attr.slug));
    for (const p of products) {
      if (!matchesSpecMap(p, others)) continue;
      const val = p.specifications?.[attr.slug];
      if (val === undefined || val === null || val === '') continue;
      const list = Array.isArray(val) ? val : [typeof val === 'boolean' ? (val ? 'true' : 'false') : String(val)];
      for (const item of list) counts.set(String(item), (counts.get(String(item)) || 0) + 1);
    }
    if (counts.size === 0 && !activeSpecs[attr.slug]) continue;
    const optMap = new Map((attr.options || []).map((o) => [o.value, o.label]));
    const unitSymbol = attr.unitId ? unitById.get(String(attr.unitId)) || null : null;
    const values = [...counts.entries()].map(([value, count]) => ({
      value,
      label: formatSpecificationValue(attr.slug, value, { unitSymbol, optionLabels: optMap }) || value,
      count,
    }));
    if (values.length > 0) {
      facetAttributes.push({
        slug: attr.slug,
        name: attrBySlug.get(attr.slug)?.name || formatSpecificationLabel(attr.slug),
        valueType: attr.valueType,
        unitSymbol,
        sortOrder,
        values,
      });
      sortOrder += 1;
    }
  }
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
