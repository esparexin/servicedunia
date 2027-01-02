const { rupeesToPaise } = require('@servicedunia/contracts');
const DeviceBrand = require('../../models/deviceBrand.model');
const QuoteCategory = require('../../models/quoteCategory.model');
const QuoteProduct = require('../../models/quoteProduct.model');

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

function parseCsvRecords(text) {
  const clean = String(text || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      if (clean[i + 1] === '\n') i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  if (rows.length === 0) return [];
  const headers = rows[0].map((h) => h.trim());
  const out = [];
  for (let i = 1; i < rows.length; i += 1) {
    const vals = rows[i];
    if (vals.every((v) => !String(v || '').trim())) continue;
    const obj = {};
    headers.forEach((h, idx) => {
      if (h) obj[h] = (vals[idx] ?? '').trim();
    });
    out.push(obj);
  }
  return out;
}

function escapeCsvCell(value) {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = FORMULA_PREFIX.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replaceAll('"', '""')}"`;
  }
  return safe;
}

function stringifyCsv(headers, records) {
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const rec of records) {
    lines.push(headers.map((h) => escapeCsvCell(rec[h])).join(','));
  }
  return `${lines.join('\r\n')}\r\n`;
}

const IMPORT_TEMPLATE_HEADERS = [
  'row_type',
  'product_id',
  'variant_id',
  'sku',
  'name',
  'slug',
  'brand_name',
  'category_name',
  'product_role',
  'model',
  'mpn',
  'barcode',
  'gtin',
  'description',
  'status',
  'mrp_paise',
  'selling_price_paise',
  'image_urls',
  'specifications',
];

function getImportTemplateCsv(sample = {}) {
  return stringifyCsv(IMPORT_TEMPLATE_HEADERS, [
    {
      row_type: 'product',
      sku: sample.sku || '',
      name: sample.name || 'Sample Product',
      slug: sample.slug || 'sample-product',
      brand_name: sample.brandName || '',
      category_name: sample.categoryName || '',
      description: sample.description || 'Sample quotation item (assign a published category before publishing)',
      status: 'DRAFT',
      mrp_paise: 0,
      selling_price_paise: 0,
    },
  ]);
}

function parsePaiseField(val, isRupees = false) {
  if (val === null || val === undefined || val === '') return undefined;
  const text = String(val).trim();
  if (!(isRupees ? /^\d+(?:\.\d{1,2})?$/ : /^\d+$/).test(text)) return Number.NaN;
  return isRupees ? rupeesToPaise(text) : Math.round(Number(text));
}

async function exportProductsToCsv(query = {}) {
  const filter = {};
  if (query.status) filter.status = query.status;
  if (query.brandId) filter.brandId = query.brandId;
  if (query.categoryId) filter.categoryIds = query.categoryId;

  const [products, categories, brands] = await Promise.all([
    QuoteProduct.find(filter).sort({ createdAt: 1 }).lean(),
    QuoteCategory.find().select('_id name').lean(),
    DeviceBrand.find().select('_id name').lean(),
  ]);
  const catMap = new Map(categories.map((c) => [String(c._id), c.name]));
  const brandMap = new Map(brands.map((b) => [String(b._id), b.name]));
  const includePricing = query.includePricing !== false;

  const rows = [];
  for (const p of products) {
    const firstCat = (p.categoryIds || []).map((id) => catMap.get(String(id))).find(Boolean) || '';
    const brandName = p.brandId ? brandMap.get(String(p.brandId)) || '' : '';
    const imageUrls = (p.images || []).map((img) => img.url).join('|');
    const baseRow = {
      row_type: 'product',
      product_id: String(p._id),
      variant_id: '',
      sku: '',
      name: p.name,
      slug: p.slug,
      brand_name: brandName,
      category_name: firstCat,
      product_role: p.productRole || 'main_product',
      model: p.model || '',
      mpn: p.mpn || '',
      barcode: p.barcode || '',
      gtin: p.gtin || '',
      description: p.description || '',
      status: p.status,
      ...(includePricing ? { mrp_paise: p.mrpPaise ?? 0, selling_price_paise: p.offerPricePaise ?? 0 } : {}),
      image_urls: imageUrls,
      specifications: p.specifications ? JSON.stringify(p.specifications) : '',
    };
    rows.push(baseRow);
    for (const v of p.variants || []) {
      rows.push({
        ...baseRow,
        row_type: 'variant',
        variant_id: String(v._id),
        sku: v.sku || '',
        model: v.model || '',
        mpn: v.mpn || '',
        barcode: v.barcode || '',
        gtin: v.gtin || '',
        ...(includePricing
          ? {
              mrp_paise: v.mrpPaise ?? p.mrpPaise ?? 0,
              selling_price_paise: v.offerPricePaise ?? p.offerPricePaise ?? 0,
            }
          : {}),
      });
    }
  }
  const headers = includePricing
    ? IMPORT_TEMPLATE_HEADERS
    : IMPORT_TEMPLATE_HEADERS.filter((h) => h !== 'mrp_paise' && h !== 'selling_price_paise');
  return stringifyCsv(headers, rows);
}

module.exports = {
  IMPORT_TEMPLATE_HEADERS,
  exportProductsToCsv,
  getImportTemplateCsv,
  parseCsvRecords,
  parsePaiseField,
  stringifyCsv,
};
