const mongoose = require('mongoose');
const { CONTENT_STATUS, DEVICE_TYPES, resolveCanonicalQuoteBrand } = require('@servicedunia/contracts');
const {
  EXCLUDED_CATEGORY_SLUGS,
  EXCLUDED_PRODUCT_SLUGS,
  MIGRATION_COLLECTIONS,
  validateAttributeRecord,
  validateCategoryRecord,
  validateTemplateRecord,
  validateUnitRecord,
} = require('./catalogueMigrationValidation');
const { resolveFieldsForSourceProduct, validateProductRecord } = require('./catalogueMigrationProductValidation');

const toIdStr = (id) => (id ? String(id) : '');
const makeObjectId = () => new mongoose.Types.ObjectId();
const mapSlugMap = (docs) => new Map((docs || []).map((d) => [String(d.slug || '').toLowerCase(), d]));

function planBrandMerge(sourceBrands, targetBrands, ctx) {
  const bySlug = mapSlugMap(targetBrands);
  const byAlias = new Map();
  for (const tb of targetBrands || []) {
    for (const alias of tb.aliases || []) byAlias.set(String(alias).toLowerCase(), tb);
  }
  const ops = [];
  const stats = { localCount: sourceBrands.length, liveCount: targetBrands.length, create: 0, update: 0, skip: 0, conflicts: 0, invalid: 0 };
  for (const sb of sourceBrands) {
    const canon = resolveCanonicalQuoteBrand(sb.slug);
    const lookupSlug = canon.status === 'canonical' || canon.status === 'alias' ? canon.brand.slug : sb.slug;
    const match = bySlug.get(lookupSlug) || byAlias.get(lookupSlug);
    if (!match) {
      const id = makeObjectId();
      ctx.brandIdMap.set(toIdStr(sb._id), id);
      ops.push({
        action: 'create',
        slug: sb.slug,
        doc: {
          _id: id,
          name: sb.name,
          slug: sb.slug,
          deviceTypes: Array.isArray(sb.deviceTypes) && sb.deviceTypes.length > 0 ? sb.deviceTypes : [DEVICE_TYPES.CCTV],
          aliases: sb.aliases || [],
          parentBrandSlug: sb.parentBrandSlug || '',
          relationshipNote: sb.relationshipNote || '',
          deskEnabled: false,
          publicStatus: CONTENT_STATUS.DRAFT,
          slugLocked: false,
        },
      });
      stats.create += 1;
      continue;
    }
    ctx.brandIdMap.set(toIdStr(sb._id), match._id);
    const mergedTypes = Array.from(new Set([...(match.deviceTypes || []), ...(sb.deviceTypes || []).filter((t) => t === DEVICE_TYPES.CCTV)]));
    const mergedAliases = Array.from(new Set([...(match.aliases || []), ...(sb.aliases || [])]));
    if (mergedTypes.length > (match.deviceTypes || []).length || mergedAliases.length > (match.aliases || []).length) {
      ops.push({
        action: 'update',
        id: match._id,
        slug: match.slug,
        before: { deviceTypes: [...(match.deviceTypes || [])], aliases: [...(match.aliases || [])] },
        patch: { deviceTypes: mergedTypes, aliases: mergedAliases },
      });
      stats.update += 1;
    } else {
      stats.skip += 1;
    }
  }
  return { ops, stats };
}

function planSimpleBySlug(items, targetDocs, idMap, validateFn, checkConflictFn) {
  const bySlug = mapSlugMap(targetDocs);
  const ops = [];
  const invalid = [];
  const conflicts = [];
  const stats = { localCount: items.length, liveCount: targetDocs.length, create: 0, update: 0, skip: 0, conflicts: 0, invalid: 0 };
  for (const item of items) {
    const existing = bySlug.get(item.slug);
    const check = validateFn(item);
    if (!check.valid) {
      invalid.push({ slug: item.slug, errors: check.errors });
      stats.invalid += 1;
      if (existing) idMap.set(toIdStr(item._id), existing._id);
      continue;
    }
    if (existing) {
      idMap.set(toIdStr(item._id), existing._id);
      const conflictMsg = checkConflictFn ? checkConflictFn(check.payload, existing) : null;
      if (conflictMsg) {
        conflicts.push({ slug: item.slug, reason: conflictMsg });
        stats.conflicts += 1;
      } else {
        stats.skip += 1;
      }
      continue;
    }
    const id = makeObjectId();
    idMap.set(toIdStr(item._id), id);
    ops.push({ action: 'create', slug: item.slug, doc: { _id: id, ...check.payload } });
    stats.create += 1;
  }
  return { ops, stats, invalid, conflicts };
}

function planCategories(sourceCats, targetCats, ctx) {
  const scoped = sourceCats.filter((c) => !EXCLUDED_CATEGORY_SLUGS.has(c.slug));
  const targetBySlug = mapSlugMap(targetCats);
  const sourceById = new Map(scoped.map((c) => [toIdStr(c._id), c]));
  const availableSlugs = new Set(targetCats.map((c) => c.slug));
  const ops = [];
  const invalid = [];
  const conflicts = [];
  const stats = { localCount: scoped.length, liveCount: targetCats.length, create: 0, update: 0, skip: 0, conflicts: 0, invalid: 0 };

  for (const c of scoped) {
    const existing = targetBySlug.get(c.slug);
    ctx.catIdMap.set(toIdStr(c._id), existing ? existing._id : makeObjectId());
  }
  for (const c of [...scoped].sort((a, b) => (a.parentId ? 1 : 0) - (b.parentId ? 1 : 0))) {
    const existing = targetBySlug.get(c.slug);
    if (existing) {
      if (existing.name !== c.name) {
        conflicts.push({ collection: 'categories', slug: c.slug, reason: `Target name "${existing.name}" differs from source "${c.name}"` });
        stats.conflicts += 1;
      } else {
        stats.skip += 1;
      }
      continue;
    }
    const parentSrc = c.parentId ? sourceById.get(toIdStr(c.parentId)) : null;
    if (c.parentId && (!parentSrc || !availableSlugs.has(parentSrc.slug))) {
      conflicts.push({ collection: 'categories', slug: c.slug, reason: `Missing or unmigrated parent category ${parentSrc?.slug || c.parentId}` });
      stats.conflicts += 1;
      continue;
    }
    const mappedParentId = c.parentId ? ctx.catIdMap.get(toIdStr(c.parentId)) : null;
    const parentTargetStatus = parentSrc ? (targetBySlug.get(parentSrc.slug)?.status || parentSrc.status) : CONTENT_STATUS.PUBLISHED;
    const targetStatus = c.status === CONTENT_STATUS.PUBLISHED && parentTargetStatus === CONTENT_STATUS.PUBLISHED
      ? CONTENT_STATUS.PUBLISHED
      : CONTENT_STATUS.DRAFT;
    const check = validateCategoryRecord(c, { mappedParentId: mappedParentId ? String(mappedParentId) : null, targetStatus });
    if (!check.valid) {
      invalid.push({ slug: c.slug, errors: check.errors });
      stats.invalid += 1;
      continue;
    }
    const attrs = (c.attributes || [])
      .map((a) => ({ attributeId: ctx.attrIdMap.get(toIdStr(a.attributeId)), isRequired: Boolean(a.isRequired), section: a.section || 'essential', sortOrder: a.sortOrder ?? 0 }))
      .filter((a) => Boolean(a.attributeId));
    availableSlugs.add(c.slug);
    ops.push({ action: 'create', slug: c.slug, doc: { _id: ctx.catIdMap.get(toIdStr(c._id)), ...check.payload, attributes: attrs, slugLocked: targetStatus !== CONTENT_STATUS.DRAFT } });
    stats.create += 1;
  }
  return { ops, stats, invalid, conflicts };
}

function planProducts(sourceProds, targetProds, sourceData, ctx) {
  const scoped = sourceProds.filter((p) => !p.isDeleted && !EXCLUDED_PRODUCT_SLUGS.has(p.slug));
  const targetBySlug = mapSlugMap(targetProds);
  const targetMpnSet = new Set(targetProds.filter((p) => p.brandId && p.mpn).map((p) => `${p.brandId}:${p.mpn}`));
  const targetSkuSet = new Set(targetProds.flatMap((p) => (p.variants || []).map((v) => v.sku).filter(Boolean)));
  const ops = [];
  const invalid = [];
  const conflicts = [];
  const warnings = [];
  const stats = { localCount: scoped.length, liveCount: targetProds.length, create: 0, update: 0, skip: 0, conflicts: 0, invalid: 0 };

  for (const p of scoped) {
    const existing = targetBySlug.get(p.slug);
    if (existing) {
      ctx.prodIdMap.set(toIdStr(p._id), existing._id);
      stats.skip += 1;
      continue;
    }
    const mappedBrandId = p.brandId ? ctx.brandIdMap.get(toIdStr(p.brandId)) : null;
    if (mappedBrandId && p.mpn && targetMpnSet.has(`${mappedBrandId}:${p.mpn}`)) {
      conflicts.push({ collection: 'products', slug: p.slug, reason: `Duplicate (brandId, mpn) collision on ${p.mpn}` });
      stats.conflicts += 1;
      continue;
    }
    const dupSku = (p.variants || []).find((v) => v.sku && targetSkuSet.has(v.sku));
    if (dupSku) {
      conflicts.push({ collection: 'products', slug: p.slug, reason: `Duplicate variant SKU collision on ${dupSku.sku}` });
      stats.conflicts += 1;
      continue;
    }
    const resolvedFields = resolveFieldsForSourceProduct(p, {
      sourceCategories: sourceData.categories,
      sourceTemplates: sourceData.templates,
      sourceAttributes: sourceData.attributes,
      sourceUnits: sourceData.units,
    });
    const check = validateProductRecord(p, {
      mappedBrandId,
      mappedCatIds: ctx.catIdMap,
      mappedTemplateId: p.templateId ? ctx.tplIdMap.get(toIdStr(p.templateId)) : null,
      mappedUnitId: p.unitId ? ctx.unitIdMap.get(toIdStr(p.unitId)) : null,
      resolvedFields,
    });
    for (const w of check.warnings) warnings.push({ collection: 'products', slug: p.slug, message: w });
    if (!check.valid) {
      invalid.push({ slug: p.slug, targetStatus: check.targetStatus, errors: check.errors });
      stats.invalid += 1;
      continue;
    }
    const id = makeObjectId();
    ctx.prodIdMap.set(toIdStr(p._id), id);
    ops.push({ action: 'create', slug: p.slug, doc: { _id: id, ...check.payload, slugLocked: check.targetStatus !== CONTENT_STATUS.DRAFT } });
    stats.create += 1;
  }
  return { ops, stats, invalid, conflicts, warnings };
}

function mapTemplateDoc(doc, ctx) {
  const check = validateTemplateRecord(doc, { mappedAttrIds: ctx.attrIdMap, mappedUnitIds: ctx.unitIdMap, mappedCatIds: ctx.catIdMap });
  if (!check.valid) return check;
  const { categoryIds, ...rest } = check.payload;
  return { valid: true, errors: [], payload: { ...rest, assignedCategoryIds: categoryIds } };
}

function buildMigrationPlan({ sourceData, targetData, collections = MIGRATION_COLLECTIONS } = {}) {
  const selected = new Set(collections);
  const ctx = { unitIdMap: new Map(), attrIdMap: new Map(), brandIdMap: new Map(), catIdMap: new Map(), tplIdMap: new Map(), prodIdMap: new Map() };
  const units = planSimpleBySlug(sourceData.units || [], targetData.units || [], ctx.unitIdMap, validateUnitRecord);
  const attributes = planSimpleBySlug(sourceData.attributes || [], targetData.attributes || [], ctx.attrIdMap, (a) =>
    validateAttributeRecord(a, a.unitId ? String(ctx.unitIdMap.get(toIdStr(a.unitId)) || '') || null : null),
  );
  const brands = planBrandMerge(sourceData.brands || [], targetData.brands || [], ctx);
  const categories = planCategories(sourceData.categories || [], targetData.categories || [], ctx);
  const templates = planSimpleBySlug(sourceData.templates || [], targetData.templates || [], ctx.tplIdMap, (t) => mapTemplateDoc(t, ctx), (p, ex) =>
    (ex.fields || []).length !== (p.fields || []).length ? `Target template has ${(ex.fields || []).length} fields vs source ${(p.fields || []).length}` : null,
  );
  const models = { ops: [], stats: { localCount: 0, liveCount: (targetData.models || []).length, create: 0, update: 0, skip: 0, conflicts: 0, invalid: 0 }, invalid: [], conflicts: [] };
  const products = planProducts(sourceData.products || [], targetData.products || [], sourceData, ctx);

  const byCol = { units, attributes, brands, categories, templates, models, products };
  const summaryTable = MIGRATION_COLLECTIONS.filter((c) => selected.has(c)).map((c) => ({ collection: c, ...byCol[c].stats }));
  return {
    selectedCollections: MIGRATION_COLLECTIONS.filter((c) => selected.has(c)),
    summaryTable,
    operations: Object.fromEntries(Object.entries(byCol).map(([k, v]) => [k, selected.has(k) ? v.ops : []])),
    invalid: Object.entries(byCol).flatMap(([col, v]) => (selected.has(col) ? (v.invalid || []).map((e) => ({ collection: col, ...e })) : [])),
    conflicts: [...categories.conflicts, ...(templates.conflicts || []).map((c) => ({ collection: 'templates', ...c })), ...products.conflicts],
    warnings: products.warnings,
    estimatedDurationMs: Math.max(500, summaryTable.reduce((s, r) => s + r.create * 45 + r.update * 30, 300)),
  };
}

module.exports = { buildMigrationPlan };
