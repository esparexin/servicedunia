const { quoteSlugify, resolveCanonicalQuoteBrand } = require('@servicedunia/contracts');
const { CONTENT_STATUS, DEVICE_TYPES, PUBLICATION_ENTITY_TYPES } = require('../../constants');
const DeviceBrand = require('../../models/deviceBrand.model');
const QuoteCategory = require('../../models/quoteCategory.model');
const QuoteMasterUnit = require('../../models/quoteMasterUnit.model');
const QuoteProduct = require('../../models/quoteProduct.model');
const { assertCanTransitionStatus, assertCanUpdateContent } = require('../publication.guard');
const { recordPublicationAudit } = require('../publication.service');
const { escapeRegex } = require('../../utils/pagination');
const { assertHasPublishedCategory, getPublishedCategoryContext } = require('./quoteCatalogueFilters');
const { buildProductImagesFromImport } = require('./quoteCsvFields');
const { cleanVerificationSourcesList, pickDefinedOptional, unsetNullishFields } = require('./quoteDtoHelpers');
const { assertPublishedImagesCount, validateAndCleanSpecs } = require('./quoteProductAdmin.service');

const createDoc = async (Model, doc, session) =>
  session ? (await Model.create([doc], { session }))[0] : await Model.create(doc);

async function resolveBrandId(brandName, status, session = null) {
  if (!brandName) return undefined;
  const resolved = resolveCanonicalQuoteBrand(brandName);
  const slug =
    resolved.status === 'canonical' || resolved.status === 'alias'
      ? resolved.brand.slug
      : quoteSlugify(brandName);
  const name =
    resolved.status === 'canonical' || resolved.status === 'alias' ? resolved.brand.name : brandName.trim();
  if (!slug) return undefined;
  let brand = await DeviceBrand.findOne({
    $or: [{ slug }, { aliases: slug }, { name: { $regex: `^${escapeRegex(name)}$`, $options: 'i' } }],
    isDeleted: { $ne: true },
  })
    .session(session)
    .select('_id')
    .lean();
  if (!brand) {
    if (status === CONTENT_STATUS.PUBLISHED) {
      throw Object.assign(new Error(`Brand "${brandName}" does not exist for PUBLISHED product`), { status: 400 });
    }
    brand = await createDoc(
      DeviceBrand,
      { name, slug, deviceTypes: [DEVICE_TYPES.CCTV], deskEnabled: false, publicStatus: CONTENT_STATUS.DRAFT },
      session,
    );
  }
  return brand._id;
}

async function resolveCategoryId(categoryName, status, session = null) {
  if (!categoryName) {
    if (status === CONTENT_STATUS.PUBLISHED) {
      throw Object.assign(new Error('Published products require a PUBLISHED category'), { status: 400 });
    }
    return undefined;
  }
  const slug = quoteSlugify(categoryName);
  let cat = await QuoteCategory.findOne({
    $or: [{ slug }, { name: { $regex: `^${escapeRegex(categoryName.trim())}$`, $options: 'i' } }],
  })
    .session(session)
    .select('_id status')
    .lean();
  if (status === CONTENT_STATUS.PUBLISHED) {
    const { categoryMap } = await getPublishedCategoryContext();
    if (!cat || !categoryMap.has(String(cat._id))) {
      throw Object.assign(
        new Error(`Category "${categoryName}" and its parent categories must exist and be PUBLISHED`),
        { status: 400 },
      );
    }
    return cat._id;
  }
  if (!cat && slug) {
    cat = await createDoc(QuoteCategory, { name: categoryName.trim(), slug, status: CONTENT_STATUS.DRAFT }, session);
  }
  return cat?._id;
}

async function resolveUnitFields(data, session = null) {
  if (data.unit === undefined && data.unitId === undefined) return {};
  if (data.unitId) {
    const found = await QuoteMasterUnit.findById(data.unitId).session(session).select('_id symbol').lean();
    if (!found) throw Object.assign(new Error(`Unit ID "${data.unitId}" not found`), { status: 400 });
    return { unitId: found._id, ...(data.unit ? { unit: data.unit } : { unit: found.symbol }) };
  }
  return { unit: data.unit };
}

async function resolveCategoryList(names, status, session) {
  const out = [];
  const seen = new Set();
  for (const name of names) {
    const cid = await resolveCategoryId(name, status, session);
    if (cid && !seen.has(String(cid))) {
      seen.add(String(cid));
      out.push(cid);
    }
  }
  return out;
}

async function applyCreateRow(row, actor, session = null) {
  const data = row.rawData || {};
  const status = data.status === CONTENT_STATUS.PUBLISHED ? assertCanTransitionStatus(CONTENT_STATUS.PUBLISHED, actor) : CONTENT_STATUS.DRAFT;
  const images = buildProductImagesFromImport({ imageUrls: data.imageUrls || [], imageAltTexts: data.imageAltTexts, imageRights: data.imageRights }) || [];
  assertPublishedImagesCount(status, images);
  const catNames = [data.categoryName, ...(data.additionalCategoryNames || [])].filter(Boolean);
  const [brandId, categoryIds, unitFields] = await Promise.all([
    resolveBrandId(data.brandName, status, session),
    catNames.length > 0
      ? resolveCategoryList(catNames, status, session)
      : status === CONTENT_STATUS.PUBLISHED
        ? resolveCategoryId(undefined, status, session).then(() => [])
        : Promise.resolve([]),
    resolveUnitFields(data, session),
  ]);
  const cleanedSpecs = await validateAndCleanSpecs(categoryIds, null, data.specifications || {}, status);
  const created = await createDoc(
    QuoteProduct,
    {
      ...(brandId ? { brandId } : {}),
      categoryIds,
      ...unitFields,
      name: data.name,
      slug: data.slug || quoteSlugify(data.name),
      productRole: data.productRole,
      ...pickDefinedOptional(data, ['model', 'mpn', 'barcode', 'gtin', 'description', 'lastVerifiedAt']),
      ...(Array.isArray(data.features) ? { features: data.features } : {}),
      ...(Array.isArray(data.verificationSources) ? { verificationSources: cleanVerificationSourcesList(data.verificationSources) } : {}),
      specifications: cleanedSpecs,
      status,
      slugLocked: status !== CONTENT_STATUS.DRAFT,
      mrpPaise: data.mrpPaise ?? 0,
      offerPricePaise: data.sellingPricePaise ?? 0,
      variants: data.sku
        ? [{ sku: data.sku, ...(data.model ? { model: data.model } : {}), mrpPaise: data.mrpPaise, offerPricePaise: data.sellingPricePaise }]
        : [],
      images,
    },
    session,
  );
  await recordPublicationAudit({
    entityType: PUBLICATION_ENTITY_TYPES.QUOTE_PRODUCT,
    entityId: created._id,
    entitySlug: created.slug,
    entityTitle: created.name,
    previousStatus: CONTENT_STATUS.DRAFT,
    nextStatus: status,
    actor,
    session,
  });
  return { productId: created._id, revalSlug: status === CONTENT_STATUS.PUBLISHED ? created.slug : null };
}

async function applyUpdateRow(row, actor, session = null) {
  const data = row.rawData || {};
  const product = await QuoteProduct.findById(row.productId).session(session);
  if (!product) throw new Error('Product missing during commit');
  assertCanUpdateContent(product, data, actor);
  const wasPublished = product.status === CONTENT_STATUS.PUBLISHED;
  if (data.status && data.status !== product.status) {
    assertCanTransitionStatus(data.status, actor);
    product.status = data.status;
    if (data.status !== CONTENT_STATUS.DRAFT) product.slugLocked = true;
  }
  const targetVariant = data._variantId ? product.variants.id(data._variantId) : null;
  if (targetVariant) {
    if (data.mrpPaise !== undefined) targetVariant.mrpPaise = data.mrpPaise;
    if (data.sellingPricePaise !== undefined) targetVariant.offerPricePaise = data.sellingPricePaise;
  } else {
    const patch = { ...data };
    unsetNullishFields(product, patch, ['model', 'mpn', 'barcode', 'gtin', 'description', 'lastVerifiedAt']);
    for (const key of ['name', 'description', 'model', 'mpn', 'barcode', 'gtin', 'productRole', 'lastVerifiedAt']) {
      if (patch[key] !== undefined) product[key] = patch[key];
    }
    if (data.brandName) product.brandId = await resolveBrandId(data.brandName, product.status, session);
    if (data.categoryName || Array.isArray(data.additionalCategoryNames)) {
      const primaryId = data.categoryName ? await resolveCategoryId(data.categoryName, product.status, session) : product.categoryIds?.[0];
      const extraIds = Array.isArray(data.additionalCategoryNames) ? await resolveCategoryList(data.additionalCategoryNames, product.status, session) : (product.categoryIds || []).slice(1);
      const merged = [primaryId, ...extraIds].filter(Boolean);
      const seen = new Set();
      product.categoryIds = merged.filter((id) => { const k = String(id); if (seen.has(k)) return false; seen.add(k); return true; });
    } else if (product.status === CONTENT_STATUS.PUBLISHED) {
      await assertHasPublishedCategory(product.categoryIds);
    }
    Object.assign(product, await resolveUnitFields(data, session));
    if (Array.isArray(data.features)) product.features = data.features;
    if (Array.isArray(data.verificationSources)) product.verificationSources = cleanVerificationSourcesList(data.verificationSources);
    const nextImgs = buildProductImagesFromImport({ imageUrls: data.imageUrls, imageAltTexts: data.imageAltTexts, imageRights: data.imageRights, existingImages: product.images || [] });
    if (nextImgs) product.images = nextImgs;
    assertPublishedImagesCount(product.status, product.images || []);
    if (data.specifications !== undefined || data.categoryName || data.additionalCategoryNames || product.status === CONTENT_STATUS.PUBLISHED) {
      product.specifications = await validateAndCleanSpecs(
        product.categoryIds, product.templateId, data.specifications ?? product.specifications, product.status,
      );
    }
    if (data.mrpPaise !== undefined) product.mrpPaise = data.mrpPaise;
    if (data.sellingPricePaise !== undefined) product.offerPricePaise = data.sellingPricePaise;
  }
  await product.save(session ? { session } : undefined);
  return { productId: product._id, revalSlug: wasPublished || product.status === CONTENT_STATUS.PUBLISHED ? product.slug : null };
}

async function applyRowRelationships(productId, relSpecs, slugToId, session = null) {
  const product = await QuoteProduct.findById(productId).session(session);
  if (!product) return;
  const existingKeys = new Set((product.relationships || []).map((r) => `${String(r.targetProductId)}::${r.relationshipType}`));
  for (const spec of relSpecs) {
    const targetId = slugToId.get(spec.targetSlug);
    if (!targetId || String(targetId) === String(product._id)) continue;
    const key = `${String(targetId)}::${spec.relationshipType}`;
    if (existingKeys.has(key)) continue;
    existingKeys.add(key);
    product.relationships.push({ targetProductId: targetId, relationshipType: spec.relationshipType, confirmedByAdmin: true, ...(spec.notes ? { notes: spec.notes } : {}) });
  }
  await product.save(session ? { session } : undefined);
}

module.exports = { applyCreateRow, applyRowRelationships, applyUpdateRow };
