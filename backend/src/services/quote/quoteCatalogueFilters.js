const {
  DEPRECATED_CAMERA_SPEC_KEYS,
  collectDescendantCategoryIds,
  filterReachablePublishedCategories,
  formatSpecificationLabel,
  formatSpecificationValue,
  normalizeWarrantyForSave,
  parseWarrantyDuration,
  resolveCanonicalQuoteBrand,
} = require('@servicedunia/contracts');
const { CONTENT_STATUS } = require('../../constants');
const DeviceBrand = require('../../models/deviceBrand.model');
const QuoteCategory = require('../../models/quoteCategory.model');
const QuoteMasterAttribute = require('../../models/quoteMasterAttribute.model');
const { escapeRegex } = require('../../utils/pagination');
const { buildQuoteProductSearchOr } = require('./quoteDto');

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

async function assertHasPublishedCategory(categoryIds = []) {
  const { categoryMap } = await getPublishedCategoryContext();
  const eligible = (categoryIds || []).some((id) => categoryMap.has(String(id)));
  if (!eligible) {
    throw Object.assign(
      new Error('Published products must belong to at least one PUBLISHED category with a PUBLISHED parent chain'),
      { status: 400 },
    );
  }
}

async function resolvePublicSearchContext(rawQuery, categoryCtx) {
  const trimmed = String(rawQuery || '').trim();
  const safe = escapeRegex(trimmed);
  if (!safe) return {};
  const rx = new RegExp(safe, 'i');
  const canonical = resolveCanonicalQuoteBrand(trimmed);
  const brandOr = [{ name: rx }, { slug: rx }, { aliases: rx }];
  if (canonical.status === 'canonical' || canonical.status === 'alias') {
    brandOr.push({ slug: canonical.brand.slug });
  }
  const [matchedBrands, searchableAttrs] = await Promise.all([
    DeviceBrand.find({ $or: brandOr }).select('_id').lean(),
    QuoteMasterAttribute.find({ isSearchable: { $ne: false } }).select('slug valueType options').lean(),
  ]);
  const matchedCategories = new Set();
  for (const cat of categoryCtx.categories) {
    if (rx.test(cat.name) || rx.test(cat.slug)) {
      for (const id of collectDescendantCategoryIds(cat.id, categoryCtx.categories)) matchedCategories.add(id);
    }
  }
  const numericVal = /^-?\d+(?:\.\d+)?$/.test(trimmed) ? Number(trimmed) : null;
  const specClauses = [];
  for (const attr of searchableAttrs) {
    const matchedOpts = (attr.options || []).filter((o) => rx.test(o.value) || rx.test(o.label)).map((o) => o.value);
    if (matchedOpts.length > 0) {
      specClauses.push({ [`specifications.${attr.slug}`]: { $in: matchedOpts } }, { [`variants.options.${attr.slug}`]: { $in: matchedOpts } });
    }
    if (attr.valueType === 'text' || attr.options?.length === 0) {
      const target = attr.valueType === 'number' && numericVal !== null ? numericVal : rx;
      if (attr.valueType !== 'number' || numericVal !== null) {
        specClauses.push({ [`specifications.${attr.slug}`]: target }, { [`variants.options.${attr.slug}`]: target });
      }
      if (attr.slug === 'warranty') {
        const parsedWarranty = parseWarrantyDuration(trimmed);
        if (parsedWarranty) {
          const normalized = normalizeWarrantyForSave(trimmed);
          const yrs = parsedWarranty.unit === 'year' ? parsedWarranty.amount : parsedWarranty.amount / 12;
          const variants = [normalized];
          if (Number.isInteger(yrs) && yrs > 0) {
            variants.push(new RegExp(`^${yrs}\\s*-?\\s*(year|years|yr|yrs)$`, 'i'), new RegExp(`^${yrs * 12}\\s*-?\\s*(month|months|mo|mos)$`, 'i'));
          }
          specClauses.push({ [`specifications.${attr.slug}`]: { $in: variants } }, { [`variants.options.${attr.slug}`]: { $in: variants } });
        }
      }
    }
  }
  return {
    brandIds: matchedBrands.map((b) => b._id),
    categoryIds: Array.from(matchedCategories),
    specClauses,
  };
}

function buildPublicProductFilter(query, categoryCtx, brandIdFilter, publishedStatus, searchContext = {}) {
  const filter = { status: publishedStatus };
  const branchNodes = categoryCtx.categories.map((c) => ({
    id: String(c._id),
    parentId: c.parentId ? String(c.parentId) : null,
  }));
  const publishedIds = branchNodes.map((n) => n.id);
  const rawCategorySlug = query.categorySlug || query.category;
  const requestedCatId = query.categoryId ? String(query.categoryId) : null;
  const targetCatId = requestedCatId
    ? (categoryCtx.categoryMap?.has(requestedCatId) ? requestedCatId : null)
    : (rawCategorySlug ? categoryCtx.slugToId.get(rawCategorySlug.toLowerCase()) : null);
  if (query.categoryId || rawCategorySlug) {
    if (!targetCatId) return { impossible: true };
    filter.categoryIds = { $in: collectDescendantCategoryIds(String(targetCatId), branchNodes) };
  } else {
    if (publishedIds.length === 0) return { impossible: true };
    filter.categoryIds = { $in: publishedIds };
  }
  if (brandIdFilter) filter.brandId = brandIdFilter;
  if (query.productRole) filter.productRole = query.productRole;
  const searchOr = buildQuoteProductSearchOr(query.q, searchContext);
  if (searchOr) filter.$or = searchOr;
  return { impossible: false, filter };
}

function toSpecFilterValues(allowed) {
  const candidates = [];
  for (const raw of allowed) {
    const val = String(raw).trim();
    if (!val) continue;
    candidates.push(val);
    if (val === 'true') candidates.push(true);
    else if (val === 'false') candidates.push(false);
    else if (/^-?\d+(?:\.\d+)?$/.test(val)) candidates.push(Number(val));
  }
  return candidates;
}

function buildSpecAndClauses(activeSpecs) {
  const clauses = [];
  for (const [key, allowed] of Object.entries(activeSpecs)) {
    if (!/^[a-z0-9_-]+$/i.test(key) || !Array.isArray(allowed) || allowed.length === 0) continue;
    const candidates = toSpecFilterValues(allowed);
    if (candidates.length === 0) continue;
    clauses.push({
      $or: [{ [`specifications.${key}`]: { $in: candidates } }, { [`variants.options.${key}`]: { $in: candidates } }],
    });
  }
  return clauses;
}

function extractProductSpecValues(product, slug) {
  const vals = new Set();
  const collect = (raw) => {
    if (raw === undefined || raw === null) return;
    if (Array.isArray(raw)) raw.forEach((v) => { const s = String(v).trim(); if (s) vals.add(s); });
    else if (typeof raw === 'boolean') vals.add(raw ? 'true' : 'false');
    else if (String(raw).trim()) vals.add(String(raw).trim());
  };
  collect(product.specifications?.[slug]);
  for (const v of product.variants || []) collect(v.options?.[slug]);
  return vals;
}

function matchesSpecMap(product, activeSpecs) {
  for (const [key, allowed] of Object.entries(activeSpecs)) {
    if (!allowed || allowed.length === 0) continue;
    const vals = extractProductSpecValues(product, key);
    if (!allowed.some((item) => vals.has(item))) return false;
  }
  return true;
}

function buildFacetAttributes({ products, attributes, units, activeSpecs, fieldOverrides = new Map() }) {
  const unitById = new Map(units.map((u) => [String(u._id), u.symbol]));
  const facetAttributes = [];
  let sortOrder = 0;
  for (const attr of attributes) {
    const counts = new Map();
    const others = Object.fromEntries(Object.entries(activeSpecs).filter(([k]) => k !== attr.slug));
    for (const p of products) {
      if (Boolean(p.specifications?.['camera-shape']) && DEPRECATED_CAMERA_SPEC_KEYS.has(attr.slug)) continue;
      if (!matchesSpecMap(p, others)) continue;
      for (const item of extractProductSpecValues(p, attr.slug)) {
        counts.set(item, (counts.get(item) || 0) + 1);
      }
    }
    if (counts.size === 0 && !activeSpecs[attr.slug]) continue;
    const ov = fieldOverrides.get(String(attr._id));
    const optSource = ov?.optionsOverride ?? attr.options ?? [];
    const optMap = new Map(optSource.map((o) => [o.value, o.label]));
    const unitId = ov?.unitIdOverride ?? attr.unitId;
    const unitSymbol = unitId ? unitById.get(String(unitId)) || null : null;
    const values = [...counts.entries()].map(([value, count]) => ({
      value,
      label: formatSpecificationValue(attr.slug, value, { unitSymbol, optionLabels: optMap }) || value,
      count,
    }));
    if (values.length > 0) {
      facetAttributes.push({
        slug: attr.slug,
        name: ov?.labelOverride || attr.name || formatSpecificationLabel(attr.slug),
        valueType: attr.valueType,
        unitSymbol,
        sortOrder,
        values,
      });
      sortOrder += 1;
    }
  }
  return facetAttributes;
}

module.exports = {
  assertHasPublishedCategory,
  buildFacetAttributes,
  buildPublicProductFilter,
  buildSpecAndClauses,
  getPublishedCategoryContext,
  matchesSpecMap,
  resolvePublicSearchContext,
};
