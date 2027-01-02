const {
  collectDescendantCategoryIds,
  getCategoryAncestorChain,
  parseSpecFilters,
  publicCatalogueFacetsResponseSchema,
  publicQuoteBrandListResponseSchema,
  publicQuoteCategoryDetailSchema,
  publicQuoteProductListResponseSchema,
  publicQuoteRecommendationListResponseSchema,
  quoteCategoryListResponseSchema,
  resolveCanonicalQuoteBrand,
} = require('@servicedunia/contracts');
const { CONTENT_STATUS } = require('../../constants');
const DeviceBrand = require('../../models/deviceBrand.model');
const QuoteMasterAttribute = require('../../models/quoteMasterAttribute.model');
const QuoteMasterUnit = require('../../models/quoteMasterUnit.model');
const QuoteProduct = require('../../models/quoteProduct.model');
const {
  buildFacetAttributes,
  buildPublicProductFilter,
  buildSpecAndClauses,
  getPublishedCategoryContext,
  resolvePublicSearchContext,
} = require('./quoteCatalogueFilters');
const { toPublicQuoteProductDto, toPublicQuoteRef, toQuoteCategoryDto } = require('./quoteDto');
const { buildPublicSpecMetadata, resolveProductForm } = require('./quoteFormTemplates.service');

async function countBranchProducts(categories, publishedIds) {
  if (publishedIds.length === 0) return new Map();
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
  const counts = new Map();
  for (const cat of categories) {
    const branchIds = collectDescendantCategoryIds(cat.id, categories);
    const unique = new Set();
    for (const bid of branchIds) {
      for (const pid of directProductIds.get(bid) || []) unique.add(pid);
    }
    counts.set(cat.id, unique.size);
  }
  return counts;
}

async function listPublicQuoteCategories(context) {
  const { categories, publishedIds } = context || await getPublishedCategoryContext();
  const counts = await countBranchProducts(categories, publishedIds);
  const items = categories
    .filter((cat) => (counts.get(cat.id) ?? 0) > 0)
    .map((cat) => toQuoteCategoryDto({ ...cat, productCount: counts.get(cat.id) }));
  return quoteCategoryListResponseSchema.parse({ items, total: items.length });
}

async function getPublicQuoteCategoryBySlug(slug) {
  const normalized = String(slug || '').trim().toLowerCase();
  if (!normalized) return null;
  const { categories, publishedIds, slugToId } = await getPublishedCategoryContext();
  const catId = slugToId.get(normalized);
  if (!catId) return null;
  const counts = await countBranchProducts(categories, publishedIds);
  const chain = getCategoryAncestorChain(catId, categories);
  const target = chain[chain.length - 1];
  if (!target) return null;
  const ancestors = chain.slice(0, -1).map((c) => toQuoteCategoryDto({ ...c, productCount: counts.get(c.id) ?? 0 }));
  const children = categories
    .filter((c) => c.parentId === target.id && (counts.get(c.id) ?? 0) > 0)
    .map((c) => toQuoteCategoryDto({ ...c, productCount: counts.get(c.id) }));
  return publicQuoteCategoryDetailSchema.parse({
    category: toQuoteCategoryDto({ ...target, productCount: counts.get(target.id) ?? 0 }),
    ancestors,
    children,
  });
}

async function listPublicQuoteBrands(storefrontContext) {
  const { publishedIds } = storefrontContext || await getPublishedCategoryContext();
  if (publishedIds.length === 0) return publicQuoteBrandListResponseSchema.parse({ items: [], total: 0 });
  const brandIds = await QuoteProduct.distinct('brandId', {
    status: CONTENT_STATUS.PUBLISHED,
    isDeleted: false,
    brandId: { $ne: null },
    categoryIds: { $in: publishedIds },
  });
  const filter = { _id: { $in: brandIds }, ...(storefrontContext && { publicStatus: CONTENT_STATUS.PUBLISHED }) };
  const brands = brandIds.length > 0 ? await DeviceBrand.find(filter).sort({ name: 1 }).lean() : [];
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
  const [brand, resolvedForm] = await Promise.all([
    doc.brandId ? DeviceBrand.findById(doc.brandId).lean() : Promise.resolve(null),
    doc.categoryIds?.length || doc.templateId
      ? resolveProductForm({
          categoryIds: (doc.categoryIds || []).map(String),
          templateId: doc.templateId ? String(doc.templateId) : null,
        }).catch(() => null)
      : Promise.resolve(null),
  ]);
  const brandMap = brand ? new Map([[String(brand._id), brand]]) : new Map();
  return toPublicQuoteProductDto(doc, categoryCtx.categoryMap, brandMap, buildPublicSpecMetadata(resolvedForm));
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
  const [products, attributes, units, resolvedBranch] = await Promise.all([
    QuoteProduct.find(built.filter).select('specifications variants.options').lean(),
    QuoteMasterAttribute.find({ isFilterable: { $ne: false } }).lean(),
    QuoteMasterUnit.find().lean(),
    targetCatId ? resolveProductForm({ categoryIds: [String(targetCatId)] }).catch(() => null) : Promise.resolve(null),
  ]);

  const fieldOverrides = new Map();
  for (const f of resolvedBranch?.fields || []) {
    fieldOverrides.set(String(f.attributeId), { labelOverride: f.name, unitIdOverride: f.unitId, optionsOverride: f.options });
  }
  const autoDeterminedSet = new Set(resolvedBranch?.autoDeterminedSlugs || []);
  const allowedSlugSet = resolvedBranch?.fields?.length
    ? new Set(resolvedBranch.fields.filter((f) => f.isFilterable !== false && !autoDeterminedSet.has(f.slug)).map((f) => f.slug))
    : null;
  const scopedAttributes = allowedSlugSet ? attributes.filter((a) => allowedSlugSet.has(a.slug)) : attributes;
  const facetAttributes = buildFacetAttributes({ products, attributes: scopedAttributes, units, activeSpecs, fieldOverrides });
  return publicCatalogueFacetsResponseSchema.parse({ attributes: facetAttributes });
}

module.exports = {
  getPublicQuoteCategoryBySlug,
  getPublicQuoteFacets,
  getPublicQuoteProductBySlug,
  listPublicQuoteBrands,
  listPublicQuoteCategories,
  listPublicQuoteProducts,
  listPublicQuoteRecommendations,
};
