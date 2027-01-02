const { buildQuoteProductSearchOr } = require('./quoteDto');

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

function buildPublicProductFilter(query, categoryCtx, brandIdFilter, publishedStatus) {
  const filter = { status: publishedStatus };
  const branchNodes = categoryCtx.categories.map((c) => ({
    id: String(c._id),
    parentId: c.parentId ? String(c.parentId) : null,
  }));
  const rawCategorySlug = query.categorySlug || query.category;
  const targetCatId =
    query.categoryId || (rawCategorySlug ? categoryCtx.slugToId.get(rawCategorySlug.toLowerCase()) : null);
  if (query.categoryId || rawCategorySlug) {
    if (!targetCatId) return { impossible: true };
    filter.categoryIds = { $in: collectDescendantCategoryIds(targetCatId, branchNodes) };
  }
  if (brandIdFilter) filter.brandId = brandIdFilter;
  if (query.productRole) filter.productRole = query.productRole;
  const searchOr = buildQuoteProductSearchOr(query.q);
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

module.exports = {
  buildPublicProductFilter,
  buildSpecAndClauses,
  matchesSpecMap,
};
