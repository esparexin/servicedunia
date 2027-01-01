const {
  formatSpecificationLabel,
  formatSpecificationValue,
  parseSpecFilters,
  publicCatalogueFacetsResponseSchema,
  publicQuoteProductListResponseSchema,
  publicQuoteRecommendationListResponseSchema,
  quoteCategoryListResponseSchema,
} = require('@servicedunia/contracts');

function collectDescendantCategoryIds(rootId, nodes) {
  const childrenByParent = new Map();
  for (const node of nodes) {
    if (!node.parentId) continue;
    const list = childrenByParent.get(node.parentId) || [];
    list.push(node.id);
    childrenByParent.set(node.parentId, list);
  }
  const visited = new Set([String(rootId)]);
  const queue = [String(rootId)];
  while (queue.length > 0) {
    const curr = queue.shift();
    for (const childId of childrenByParent.get(curr) || []) {
      if (!visited.has(childId)) {
        visited.add(childId);
        queue.push(childId);
      }
    }
  }
  return Array.from(visited);
}
const { CONTENT_STATUS } = require('../../constants');
const DeviceBrand = require('../../models/deviceBrand.model');
const QuoteCategory = require('../../models/quoteCategory.model');
const QuoteMasterAttribute = require('../../models/quoteMasterAttribute.model');
const QuoteMasterUnit = require('../../models/quoteMasterUnit.model');
const QuoteProduct = require('../../models/quoteProduct.model');
const {
  buildQuoteProductSearchOr,
  toPublicQuoteProductDto,
  toPublicQuoteRef,
  toQuoteCategoryDto,
} = require('./quoteDto');

async function getPublishedCategoryContext() {
  const categories = await QuoteCategory.find({ status: CONTENT_STATUS.PUBLISHED })
    .sort({ displayOrder: 1, name: 1 })
    .lean();
  const categoryMap = new Map(categories.map((c) => [String(c._id), c]));
  const slugToId = new Map(categories.map((c) => [c.slug, String(c._id)]));
  return { categories, categoryMap, slugToId };
}

function buildPublicProductFilter(query, categoryCtx, brandIdFilter) {
  const filter = { status: CONTENT_STATUS.PUBLISHED };
  const branchNodes = categoryCtx.categories.map((c) => ({
    id: String(c._id),
    parentId: c.parentId ? String(c.parentId) : null,
  }));
  const rawCategorySlug = query.categorySlug || query.category;
  const targetCatId =
    query.categoryId || (rawCategorySlug ? categoryCtx.slugToId.get(rawCategorySlug.toLowerCase()) : null);
  if (query.categoryId || rawCategorySlug) {
    if (!targetCatId) return { impossible: true };
    const branchIds = collectDescendantCategoryIds(targetCatId, branchNodes);
    filter.categoryIds = { $in: branchIds };
  }
  if (brandIdFilter) filter.brandId = brandIdFilter;
  if (query.productRole) filter.productRole = query.productRole;
  const searchOr = buildQuoteProductSearchOr(query.q);
  if (searchOr) filter.$or = searchOr;
  return { impossible: false, filter };
}

function matchesSpecMap(product, activeSpecs) {
  for (const [key, allowed] of Object.entries(activeSpecs)) {
    if (!allowed || allowed.length === 0) continue;
    const vals = new Set();
    const collect = (raw) => {
      if (raw === undefined || raw === null) return;
      if (Array.isArray(raw)) raw.forEach((v) => vals.add(String(v).trim()));
      else if (typeof raw === 'boolean') vals.add(raw ? 'true' : 'false');
      else if (String(raw).trim()) vals.add(String(raw).trim());
    };
    collect(product.specifications?.[key]);
    for (const v of product.variants || []) collect(v.options?.[key]);
    if (!allowed.some((item) => vals.has(item))) return false;
  }
  return true;
}

async function listPublicQuoteCategories() {
  const { categories } = await getPublishedCategoryContext();
  const items = categories.map(toQuoteCategoryDto);
  return quoteCategoryListResponseSchema.parse({ items, total: items.length });
}

async function listPublicQuoteBrands() {
  const brandIds = await QuoteProduct.distinct('brandId', {
    status: CONTENT_STATUS.PUBLISHED,
    brandId: { $ne: null },
  });
  if (brandIds.length === 0) return [];
  const brands = await DeviceBrand.find({ _id: { $in: brandIds } }).sort({ name: 1 }).lean();
  return brands.map(toPublicQuoteRef);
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
  const built = buildPublicProductFilter(query, categoryCtx, brandFilter);
  if (built.impossible) return publicQuoteProductListResponseSchema.parse({ items: [], total: 0 });

  const sortOrder =
    query.sort === 'newest'
      ? { createdAt: -1, name: 1 }
      : query.sort === 'name_desc'
        ? { name: -1, _id: 1 }
        : { name: 1, _id: 1 };
  const activeSpecs = parseSpecFilters(query.specs);
  const hasSpecFilters = Object.keys(activeSpecs).length > 0;
  const rawDocs = await QuoteProduct.find(built.filter).sort(sortOrder).lean();
  const filtered = hasSpecFilters ? rawDocs.filter((doc) => matchesSpecMap(doc, activeSpecs)) : rawDocs;

  const limit = Number(query.limit) || 24;
  const offset = Number(query.offset) || 0;
  const paged = filtered.slice(offset, offset + limit);
  const brandIds = Array.from(new Set(paged.map((p) => p.brandId).filter(Boolean)));
  const brands = brandIds.length > 0 ? await DeviceBrand.find({ _id: { $in: brandIds } }).lean() : [];
  const brandMap = new Map(brands.map((b) => [String(b._id), b]));

  return publicQuoteProductListResponseSchema.parse({
    items: paged.map((doc) => toPublicQuoteProductDto(doc, categoryCtx.categoryMap, brandMap)),
    total: filtered.length,
  });
}

async function getPublicQuoteProductBySlug(slug) {
  const categoryCtx = await getPublishedCategoryContext();
  const doc = await QuoteProduct.findOne({
    slug: String(slug || '').trim().toLowerCase(),
    status: CONTENT_STATUS.PUBLISHED,
  }).lean();
  if (!doc) return null;
  const brand = doc.brandId ? await DeviceBrand.findById(doc.brandId).lean() : null;
  const brandMap = brand ? new Map([[String(brand._id), brand]]) : new Map();
  return toPublicQuoteProductDto(doc, categoryCtx.categoryMap, brandMap);
}

async function listPublicQuoteRecommendations(productIdOrSlug) {
  const isObjectId = /^[a-f0-9]{24}$/i.test(String(productIdOrSlug || ''));
  const source = await QuoteProduct.findOne({
    ...(isObjectId ? { _id: productIdOrSlug } : { slug: String(productIdOrSlug || '').toLowerCase() }),
    status: CONTENT_STATUS.PUBLISHED,
  }).lean();
  if (!source) return publicQuoteRecommendationListResponseSchema.parse([]);
  const confirmed = (source.relationships || []).filter((r) => r.confirmedByAdmin !== false);
  if (confirmed.length === 0) return publicQuoteRecommendationListResponseSchema.parse([]);
  const targets = await QuoteProduct.find({
    _id: { $in: confirmed.map((r) => r.targetProductId) },
    status: CONTENT_STATUS.PUBLISHED,
  }).lean();
  const categoryCtx = await getPublishedCategoryContext();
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
          notes: rel.notes ?? null,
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
  const built = buildPublicProductFilter(query, categoryCtx, brandFilter);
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
