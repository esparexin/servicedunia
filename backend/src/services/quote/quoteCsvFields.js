const { formatVerificationSources, quoteSlugify, rupeesToPaise, verificationSourceSchema } = require('@servicedunia/contracts');
const { CONTENT_STATUS } = require('../../constants');

const ROW_PARSE_ERRORS = new WeakMap();
const getRowParseErrors = (norm) => ROW_PARSE_ERRORS.get(norm) || [];

function parsePaiseField(val, isRupees = false) {
  if (val === null || val === undefined || val === '') return undefined;
  const text = String(val).trim();
  if (!(isRupees ? /^\d+(?:\.\d{1,2})?$/ : /^\d+$/).test(text)) return Number.NaN;
  return isRupees ? rupeesToPaise(text) : Math.round(Number(text));
}

function pick(raw, ...keys) {
  for (const key of keys) {
    if (raw[key]?.trim()) return raw[key].trim();
  }
  return undefined;
}

function normalizeStatusInput(rawStatus) {
  if (!rawStatus) return undefined;
  const upper = rawStatus.trim().toUpperCase();
  if (upper === 'ACTIVE' || upper === 'PUBLISHED') return CONTENT_STATUS.PUBLISHED;
  if (upper === 'ARCHIVED' || upper === 'INACTIVE') return CONTENT_STATUS.ARCHIVED;
  if (upper === 'DRAFT') return CONTENT_STATUS.DRAFT;
  return rawStatus.trim();
}

function parseSpecJsonColumn(rawValue) {
  const text = String(rawValue ?? '').trim();
  if (!text) return { value: undefined };
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { error: 'specifications must be a JSON object' };
    }
    return { value: parsed };
  } catch {
    return { error: 'specifications must contain valid JSON' };
  }
}

function dedupeByKey(items, keyFn) {
  const seen = new Set();
  const out = [];
  for (const item of items) {
    const key = keyFn(item);
    if (!seen.has(key)) {
      seen.add(key);
      out.push(item);
    }
  }
  return out;
}

function parseCollectionCell(raw, label, textSplitter, mapJsonItem, mapTextToken) {
  const text = String(raw ?? '').trim();
  if (!text) return { value: undefined };
  if (text.startsWith('[')) {
    try {
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) return { error: `${label} JSON must be an array` };
      const out = [];
      for (const entry of parsed) {
        const res = mapJsonItem(entry);
        if (res.error) return { error: res.error };
        if (res.value !== undefined) out.push(res.value);
      }
      return { value: out };
    } catch {
      return { error: `${label} contains invalid JSON` };
    }
  }
  const out = [];
  for (const token of textSplitter(text)) {
    const res = mapTextToken(token);
    if (res.error) return { error: res.error };
    if (res.value !== undefined) out.push(res.value);
  }
  return { value: out };
}

function parseListColumn(raw, label, { dedupe = true, preserveBlanks = false } = {}) {
  const mapItem = (v) => {
    const s = String(v ?? '').trim();
    return s || preserveBlanks ? { value: s } : {};
  };
  const res = parseCollectionCell(raw, label, (t) => t.split('|'), mapItem, mapItem);
  if (res.error || !res.value) return res;
  return { value: dedupe ? dedupeByKey(res.value, (s) => s.toLowerCase()) : res.value };
}

function parseRelationshipsColumn(raw) {
  const res = parseCollectionCell(
    raw,
    'relationships',
    (t) => t.split('|').map((s) => s.trim()).filter(Boolean),
    (item) => {
      if (!item || typeof item !== 'object') return { error: 'Each relationship entry must be an object' };
      return {
        value: {
          targetSlug: String(item.targetSlug || '').trim().toLowerCase(),
          relationshipType: String(item.relationshipType || '').trim(),
          ...(item.notes ? { notes: String(item.notes).trim() } : {}),
        },
      };
    },
    (token) => {
      const c1 = token.indexOf(':');
      if (c1 <= 0) return { error: `Invalid relationship "${token}" (expected target-slug:relationship_type)` };
      const targetSlug = token.slice(0, c1).trim().toLowerCase();
      const rest = token.slice(c1 + 1);
      const c2 = rest.indexOf(':');
      const relationshipType = (c2 === -1 ? rest : rest.slice(0, c2)).trim();
      const notes = c2 === -1 ? '' : rest.slice(c2 + 1).trim();
      if (!targetSlug || !relationshipType) {
        return { error: `Invalid relationship "${token}" (target slug and type are required)` };
      }
      return { value: { targetSlug, relationshipType, ...(notes ? { notes } : {}) } };
    },
  );
  if (res.error || !res.value) return res;
  return { value: dedupeByKey(res.value, (r) => `${r.targetSlug}::${r.relationshipType}`) };
}

function parseVerificationSourcesColumn(raw) {
  const validateSource = (entry) => {
    const check = verificationSourceSchema.safeParse(entry);
    return check.success
      ? { value: check.data }
      : { error: check.error.issues[0]?.message || 'Invalid verification source entry' };
  };
  const res = parseCollectionCell(
    raw,
    'verification_sources',
    (t) => t.split(/\r?\n|;;/).map((l) => l.trim()).filter(Boolean),
    validateSource,
    (line) => {
      const sep = line.indexOf('|');
      if (sep <= 0) return { error: `Invalid verification source "${line}" (expected "Label | https://url")` };
      return validateSource({ label: line.slice(0, sep).trim(), url: line.slice(sep + 1).trim() });
    },
  );
  if (res.error || !res.value) return res;
  return { value: dedupeByKey(res.value, (s) => `${s.label.toLowerCase()}::${s.url}`) };
}

function extractExtendedImportFields(raw) {
  const parseErrors = [];
  const collect = (res, field) => {
    if (res.error) parseErrors.push({ field, reason: res.error });
    return res.value;
  };
  const imgRaw = pick(raw, 'image_urls', 'images', 'image_url');
  const imageUrls = imgRaw ? imgRaw.split('|').map((u) => u.trim()).filter(Boolean) : undefined;
  if (imageUrls && new Set(imageUrls).size !== imageUrls.length) {
    parseErrors.push({ field: 'imageUrls', reason: 'Duplicate image URLs found in image_urls column' });
  }
  return {
    additionalCategoryNames: collect(parseListColumn(pick(raw, 'additional_categories', 'additionalCategories'), 'additional_categories'), 'additionalCategoryNames'),
    unit: pick(raw, 'unit', 'Unit'),
    unitId: pick(raw, 'unit_id', 'unitId')?.toLowerCase(),
    features: collect(parseListColumn(pick(raw, 'features', 'Features'), 'features'), 'features'),
    imageUrls,
    imageAltTexts: collect(parseListColumn(pick(raw, 'image_alt_texts', 'image_alt_text'), 'image_alt_texts', { dedupe: false, preserveBlanks: true }), 'imageAltTexts'),
    imageRights: collect(parseListColumn(pick(raw, 'image_rights', 'image_rights_status'), 'image_rights', { dedupe: false }), 'imageRights'),
    relationships: collect(parseRelationshipsColumn(pick(raw, 'relationships', 'Relationships')), 'relationships'),
    verificationSources: collect(parseVerificationSourcesColumn(pick(raw, 'verification_sources', 'verificationSources')), 'verificationSources'),
    lastVerifiedAt: pick(raw, 'last_verified_at', 'lastVerifiedAt'),
    parseErrors,
  };
}

function buildProductImagesFromImport({ imageUrls, imageAltTexts, imageRights, existingImages = [] }) {
  if (Array.isArray(imageUrls)) {
    return dedupeByKey(imageUrls.map((u) => String(u || '').trim()).filter(Boolean), (u) => u).map((url, idx) => ({
      url,
      altText: imageAltTexts?.[idx] ?? existingImages?.[idx]?.altText ?? '',
      rightsStatus: imageRights?.[idx] ?? existingImages?.[idx]?.rightsStatus ?? 'manual_upload',
      sortOrder: idx,
      isPrimary: idx === 0,
    }));
  }
  if (!Array.isArray(imageAltTexts) && !Array.isArray(imageRights)) return null;
  return existingImages.map((img, idx) => ({
    ...(img.toObject ? img.toObject() : img),
    ...(imageAltTexts?.[idx] !== undefined ? { altText: imageAltTexts[idx] } : {}),
    ...(imageRights?.[idx] !== undefined ? { rightsStatus: imageRights[idx] } : {}),
  }));
}

function formatRelationshipsCell(relationships, slugById) {
  return (relationships || [])
    .map((rel) => {
      const slug = slugById.get(String(rel.targetProductId));
      if (!slug) return '';
      return rel.notes ? `${slug}:${rel.relationshipType}:${rel.notes}` : `${slug}:${rel.relationshipType}`;
    })
    .filter(Boolean)
    .join('|');
}

function normalizeImportRow(raw) {
  const name = pick(raw, 'name', 'Name', 'product_name', 'Product Name');
  const specRaw = pick(raw, 'specifications', 'Specifications');
  const parsedSpec = specRaw ? parseSpecJsonColumn(specRaw) : undefined;
  const { parseErrors, ...extended } = extractExtendedImportFields(raw);
  const normalized = {
    rowType: pick(raw, 'row_type')?.toLowerCase(),
    productId: pick(raw, 'product_id')?.toLowerCase(),
    variantId: pick(raw, 'variant_id')?.toLowerCase(),
    sku: pick(raw, 'sku', 'SKU'),
    name,
    slug: pick(raw, 'slug', 'Slug') || (name ? quoteSlugify(name) : undefined),
    brandName: pick(raw, 'brand_name', 'brand', 'Brand'),
    categoryName: pick(raw, 'category_name', 'category', 'Category'),
    productRole: pick(raw, 'product_role', 'role')?.toLowerCase(),
    model: pick(raw, 'model', 'Model'),
    mpn: pick(raw, 'mpn', 'MPN'),
    barcode: pick(raw, 'barcode', 'Barcode'),
    gtin: pick(raw, 'gtin', 'GTIN'),
    description: pick(raw, 'description', 'Description'),
    specifications: parsedSpec ? (parsedSpec.error ? specRaw : parsedSpec.value) : undefined,
    status: normalizeStatusInput(pick(raw, 'status', 'Status')),
    mrpPaise: parsePaiseField(raw.mrp_paise, false) ?? parsePaiseField(raw.mrp_rupees ?? raw.mrp, true),
    sellingPricePaise:
      parsePaiseField(raw.selling_price_paise ?? raw.offer_price_paise, false) ??
      parsePaiseField(raw.selling_price_rupees ?? raw.selling_price, true),
    ...extended,
  };
  const out = Object.fromEntries(Object.entries(normalized).filter(([, v]) => v !== undefined));
  if (parseErrors.length > 0) ROW_PARSE_ERRORS.set(out, parseErrors);
  return out;
}

module.exports = {
  buildProductImagesFromImport,
  formatRelationshipsCell,
  formatVerificationSourcesCell: formatVerificationSources,
  getRowParseErrors,
  normalizeImportRow,
  parsePaiseField,
  parseSpecJsonColumn,
};
