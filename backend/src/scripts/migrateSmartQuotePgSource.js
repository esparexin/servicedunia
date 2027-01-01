const { execFileSync } = require('node:child_process');

function buildPgExportSql(shopSlug) {
  const escaped = String(shopSlug).replace(/'/g, "''");
  return `
WITH target_shop AS (SELECT id, slug FROM shops WHERE slug = '${escaped}' LIMIT 1)
SELECT json_build_object(
  'shopSlug', (SELECT slug FROM target_shop),
  'categories', COALESCE((SELECT json_agg(json_build_object(
    'legacyId', c.id, 'name', c.name, 'slug', c.slug, 'parentSlug', pc.slug,
    'description', c.description, 'imageUrl', c.image_url, 'displayOrder', c.display_order, 'status', c.status
  )) FROM categories c LEFT JOIN categories pc ON pc.id = c.parent_id WHERE c.shop_id = (SELECT id FROM target_shop)), '[]'::json),
  'brands', COALESCE((SELECT json_agg(json_build_object(
    'legacyId', b.id, 'name', b.name, 'slug', b.slug, 'aliases', COALESCE(b.aliases, '[]'::jsonb)
  )) FROM brands b WHERE b.shop_id = (SELECT id FROM target_shop)), '[]'::json),
  'guestSessions', COALESCE((SELECT json_agg(json_build_object(
    'legacyId', gs.id, 'sessionTokenHash', gs.session_token_hash, 'customerName', gs.customer_name,
    'customerEmail', gs.customer_email, 'customerPhone', gs.customer_phone,
    'customerAddress', gs.customer_address, 'expiresAt', gs.expires_at
  )) FROM guest_sessions gs WHERE gs.shop_id = (SELECT id FROM target_shop)), '[]'::json),
  'products', COALESCE((SELECT json_agg(json_build_object(
    'legacyId', p.id, 'name', p.name, 'slug', p.slug, 'productRole', p.product_role,
    'model', p.model, 'mpn', p.mpn, 'barcode', p.barcode, 'gtin', p.gtin,
    'description', p.description, 'unit', p.unit, 'specifications', p.specifications,
    'specReviewRequired', p.spec_review_required, 'status', p.status,
    'mrpPaise', p.mrp_paise, 'offerPricePaise', p.offer_price_paise,
    'discountType', p.discount_type, 'discountValue', p.discount_value,
    'templateSlug', (SELECT pft.slug FROM product_form_templates pft WHERE pft.id = p.template_id),
    'brand', (SELECT json_build_object('name', b.name, 'slug', b.slug) FROM brands b WHERE b.id = p.brand_id),
    'categorySlugs', COALESCE((SELECT json_agg(c.slug) FROM product_categories pc JOIN categories c ON c.id = pc.category_id WHERE pc.product_id = p.id), '[]'::json),
    'variants', COALESCE((SELECT json_agg(json_build_object(
      'legacyId', v.id, 'sku', v.sku, 'model', v.model, 'mpn', v.mpn, 'barcode', v.barcode,
      'gtin', v.gtin, 'options', v.options, 'mrpPaise', v.mrp_paise,
      'offerPricePaise', v.offer_price_paise, 'discountType', v.discount_type, 'discountValue', v.discount_value
    )) FROM product_variants v WHERE v.product_id = p.id), '[]'::json),
    'images', COALESCE((SELECT json_agg(json_build_object(
      'legacyId', pi.id, 'url', pi.url, 'altText', pi.alt_text,
      'sortOrder', pi.sort_order, 'isPrimary', pi.is_primary, 'rightsStatus', pi.rights_status
    ) ORDER BY pi.sort_order) FROM product_images pi WHERE pi.product_id = p.id), '[]'::json)
  )) FROM products p WHERE p.shop_id = (SELECT id FROM target_shop)), '[]'::json),
  'quotations', COALESCE((SELECT json_agg(json_build_object(
    'legacyId', qr.id, 'referenceNumber', qr.reference_number, 'guestSessionLegacyId', qr.guest_session_id,
    'idempotencyKey', qr.idempotency_key, 'customerName', qr.customer_name,
    'customerEmail', qr.customer_email, 'customerPhone', qr.customer_phone,
    'customerAddress', qr.customer_address, 'customerNotes', qr.customer_notes,
    'status', qr.status, 'revisionNumber', qr.revision_number,
    'expectedResponseText', qr.expected_response_text, 'subtotalPaise', qr.subtotal_paise,
    'discountTotalPaise', qr.discount_total_paise, 'grandTotalPaise', qr.grand_total_paise,
    'companySnapshot', qr.company_snapshot, 'deliveryStatus', qr.delivery_status,
    'items', COALESCE((SELECT json_agg(json_build_object(
      'legacyId', qi.id, 'productLegacyId', qi.product_id, 'variantLegacyId', qi.variant_id,
      'itemType', qi.item_type, 'pricingStatus', qi.pricing_status, 'productName', qi.product_name,
      'productSlug', qi.product_slug, 'variantModel', qi.variant_model, 'requestedSpecs', qi.requested_specs,
      'sku', qi.sku, 'unit', qi.unit, 'quantity', qi.quantity, 'mrpPaise', qi.mrp_paise,
      'offerPricePaise', qi.offer_price_paise, 'discountType', qi.discount_type,
      'discountValue', qi.discount_value, 'discountAmountPaise', qi.discount_amount_paise,
      'finalUnitPricePaise', qi.final_unit_price_paise, 'lineTotalPaise', qi.line_total_paise, 'createdAt', qi.created_at
    )) FROM quotation_items qi WHERE qi.quotation_id = qr.id), '[]'::json),
    'revisions', COALESCE((SELECT json_agg(json_build_object(
      'legacyId', rev.id, 'revisionNumber', rev.revision_number, 'subtotalPaise', rev.subtotal_paise,
      'discountTotalPaise', rev.discount_total_paise, 'grandTotalPaise', rev.grand_total_paise,
      'itemsSnapshot', rev.items_snapshot, 'companySnapshot', rev.company_snapshot,
      'customerAddressSnapshot', rev.customer_address_snapshot, 'createdAt', rev.created_at
    ) ORDER BY rev.revision_number) FROM quotation_revisions rev WHERE rev.quotation_id = qr.id), '[]'::json)
  )) FROM quotation_requests qr WHERE qr.shop_id = (SELECT id FROM target_shop)), '[]'::json)
);`;
}

function loadSnapshotFromPg(databaseUrl, shopSlug) {
  if (!databaseUrl) throw new Error('SOURCE_DATABASE_URL is required when migrating from PostgreSQL');
  const raw = execFileSync('psql', [databaseUrl, '-Atc', buildPgExportSql(shopSlug)], {
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
  });
  return JSON.parse(raw);
}

module.exports = { buildPgExportSql, loadSnapshotFromPg };
