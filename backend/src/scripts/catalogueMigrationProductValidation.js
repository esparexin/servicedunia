const {
  CONTENT_STATUS,
  adminQuoteProductCreateSchema,
  getCategoryAncestorChain,
  mergeResolvedFieldLists,
  toResolvedFieldFromCategoryAttribute,
  toResolvedFieldFromTemplate,
  validateSpecificationsAgainstFields,
} = require('@servicedunia/contracts');
const {
  cleanStr,
  formatZodError,
  isValidPublicImageUrl,
} = require('./catalogueMigrationValidation');

function resolveFieldsForSourceProduct(
  doc,
  { sourceCategories, sourceTemplates, sourceAttributes, sourceUnits, excludeCategorySlugs = new Set() },
) {
  const catNodes = sourceCategories
    .filter((c) => !excludeCategorySlugs.has(c.slug))
    .map((c) => ({ ...c, id: String(c._id), parentId: c.parentId ? String(c.parentId) : null }));
  const unitSymbols = new Map(sourceUnits.map((u) => [String(u._id), u.symbol]));
  const attrMap = new Map(
    sourceAttributes.map((a) => [
      String(a._id),
      { ...a, id: String(a._id), unitId: a.unitId ? String(a.unitId) : null, createdAt: new Date(0).toISOString(), updatedAt: new Date(0).toISOString() },
    ]),
  );
  const tplByCatId = new Map();
  for (const t of sourceTemplates) {
    if (t.isActive === false) continue;
    for (const cid of t.assignedCategoryIds || []) tplByCatId.set(String(cid), t);
  }
  const branchLists = [];
  for (const rawCid of doc.categoryIds || []) {
    const chain = getCategoryAncestorChain(String(rawCid), catNodes);
    const tplCat = [...chain].reverse().find((c) => tplByCatId.has(c.id));
    const tpl = tplCat ? tplByCatId.get(tplCat.id) : null;
    const list = tpl
      ? (tpl.fields || [])
          .map((f) => {
            const attr = attrMap.get(String(f.attributeId));
            if (!attr) return null;
            const dto = { ...f, templateId: String(tpl._id), unitIdOverride: f.unitIdOverride ? String(f.unitIdOverride) : null, attribute: attr };
            return toResolvedFieldFromTemplate(dto, unitSymbols, tplCat.id);
          })
          .filter(Boolean)
      : [];
    for (const node of chain) {
      for (const ca of node.attributes || []) {
        const attr = attrMap.get(String(ca.attributeId));
        if (attr) list.push(toResolvedFieldFromCategoryAttribute({ ...ca, attribute: attr, attributeId: String(ca.attributeId) }, unitSymbols, node.id));
      }
    }
    branchLists.push(list);
  }
  return mergeResolvedFieldLists(branchLists);
}

function validateProductRecord(
  doc,
  { mappedBrandId, mappedCatIds, mappedTemplateId, mappedUnitId, resolvedFields, holdDraftSlugs = new Set() },
) {
  const errors = [];
  const warnings = [];
  const shouldHoldDraft =
    holdDraftSlugs.has(doc.slug) ||
    Boolean(doc.specReviewRequired) ||
    !Array.isArray(doc.images) ||
    doc.images.length === 0;
  const targetStatus = doc.status === CONTENT_STATUS.PUBLISHED && !shouldHoldDraft ? CONTENT_STATUS.PUBLISHED : CONTENT_STATUS.DRAFT;
  if (doc.status === CONTENT_STATUS.PUBLISHED && targetStatus === CONTENT_STATUS.DRAFT) {
    warnings.push('Publication status held as DRAFT pending owner verification');
  }
  const images = [];
  for (const img of doc.images || []) {
    if (!isValidPublicImageUrl(img.url)) {
      errors.push(`Invalid or non-HTTPS product image URL: ${img.url}`);
      continue;
    }
    images.push({
      ...(cleanStr(img.public_id) ? { public_id: cleanStr(img.public_id) } : {}),
      url: img.url.trim(),
      altText: img.altText || '',
      sortOrder: img.sortOrder ?? 0,
      isPrimary: Boolean(img.isPrimary),
      rightsStatus: img.rightsStatus || 'manual_upload',
    });
  }
  if (images.length === 0) warnings.push('Product has 0 images');
  const categoryIds = (doc.categoryIds || []).map((id) => mappedCatIds.get(String(id))).filter(Boolean).map(String);
  if (categoryIds.length === 0) errors.push('Product has no valid mapped categoryIds');
  const payload = {
    ...(mappedBrandId ? { brandId: String(mappedBrandId) } : {}),
    ...(mappedTemplateId ? { templateId: String(mappedTemplateId) } : {}),
    ...(mappedUnitId ? { unitId: String(mappedUnitId) } : {}),
    categoryIds,
    name: doc.name,
    slug: doc.slug,
    productRole: doc.productRole || 'main_product',
    ...(cleanStr(doc.model) ? { model: cleanStr(doc.model) } : {}),
    ...(cleanStr(doc.mpn) ? { mpn: cleanStr(doc.mpn) } : {}),
    ...(cleanStr(doc.barcode) ? { barcode: cleanStr(doc.barcode) } : {}),
    ...(cleanStr(doc.gtin) ? { gtin: cleanStr(doc.gtin) } : {}),
    ...(cleanStr(doc.description) ? { description: cleanStr(doc.description) } : {}),
    ...(Array.isArray(doc.features) && doc.features.length > 0 ? { features: doc.features } : {}),
    ...(Array.isArray(doc.verificationSources) && doc.verificationSources.length > 0 ? { verificationSources: doc.verificationSources } : {}),
    ...(cleanStr(doc.lastVerifiedAt) ? { lastVerifiedAt: cleanStr(doc.lastVerifiedAt) } : {}),
    unit: doc.unit || 'piece',
    specifications: doc.specifications || {},
    specReviewRequired: Boolean(doc.specReviewRequired),
    status: targetStatus,
    mrpPaise: doc.mrpPaise ?? 0,
    offerPricePaise: doc.offerPricePaise ?? 0,
    discountType: doc.discountType || 'none',
    discountValue: doc.discountValue ?? 0,
    variants: doc.variants || [],
    images,
  };
  const parsed = adminQuoteProductCreateSchema.safeParse(payload);
  if (!parsed.success) errors.push(...formatZodError(parsed.error));
  const specErr = validateSpecificationsAgainstFields(resolvedFields || [], payload.specifications, {
    enforceRequired: targetStatus === CONTENT_STATUS.PUBLISHED,
  });
  if (specErr) errors.push(`Specification schema error: ${specErr}`);
  return { valid: errors.length === 0, errors, warnings, targetStatus, payload };
}

module.exports = { resolveFieldsForSourceProduct, validateProductRecord };
