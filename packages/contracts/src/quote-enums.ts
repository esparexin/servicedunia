export const QUOTE_STORAGE_KEYS = {
  BASKET_STORAGE_KEY: 'servicedunia_quote_basket',
  LEGACY_BASKET_STORAGE_KEY: 'palnadu_quote_basket',
  CART_COOKIE_NAME: 'sd_quote_cart',
  GUEST_COOKIE_NAME: 'sd_quote_guest',
  GUEST_SESSION_TTL_DAYS: 30,
} as const;

export const QUOTE_REFERENCE_PREFIX = 'QT' as const;

export const QUOTE_STATUS = {
  SUBMITTED: 'submitted',
  DRAFT: 'draft',
  ISSUED: 'issued',
  DELIVERED: 'delivered',
  REJECTED: 'rejected',
} as const;

export type QuoteStatus = (typeof QUOTE_STATUS)[keyof typeof QUOTE_STATUS];

export const QUOTE_DELIVERY_STATUS = {
  NOT_APPLICABLE: 'not_applicable',
  PENDING: 'pending',
  SENT: 'sent',
  DELIVERED: 'delivered',
  FAILED: 'failed',
} as const;

export type QuoteDeliveryStatus =
  (typeof QUOTE_DELIVERY_STATUS)[keyof typeof QUOTE_DELIVERY_STATUS];

export const QUOTE_ITEM_TYPE = {
  CATALOGUE: 'catalogue',
  UNLISTED: 'unlisted',
} as const;

export type QuoteItemType = (typeof QUOTE_ITEM_TYPE)[keyof typeof QUOTE_ITEM_TYPE];

export const QUOTE_ITEM_PRICING_STATUS = {
  QUOTED: 'quoted',
  PRICE_AWAITED: 'price_awaited',
  NOT_AVAILABLE: 'not_available',
} as const;

export type QuoteItemPricingStatus =
  (typeof QUOTE_ITEM_PRICING_STATUS)[keyof typeof QUOTE_ITEM_PRICING_STATUS];

export const PRICING_DISCOUNT_TYPES = {
  NONE: 'none',
  FIXED: 'fixed',
  PERCENTAGE: 'percentage',
} as const;

export type PricingDiscountType =
  (typeof PRICING_DISCOUNT_TYPES)[keyof typeof PRICING_DISCOUNT_TYPES];

export const QUOTE_PRODUCT_ROLE = {
  MAIN_PRODUCT: 'main_product',
  ACCESSORY: 'accessory',
  COMPONENT: 'component',
  SPARE_PART: 'spare_part',
  CONSUMABLE: 'consumable',
} as const;

export type QuoteProductRole = (typeof QUOTE_PRODUCT_ROLE)[keyof typeof QUOTE_PRODUCT_ROLE];

export const QUOTE_PRODUCT_RELATIONSHIP_TYPES = [
  'related',
  'complementary',
  'compatible',
  'required_dependency',
  'optional_accessory',
  'recommended_upgrade',
  'installation_requirement',
] as const;

export type QuoteProductRelationshipType = (typeof QUOTE_PRODUCT_RELATIONSHIP_TYPES)[number];

export const QUOTE_PRODUCT_IMAGE_LIMITS = {
  MIN_FOR_PUBLISHED: 0,
  MAX_PER_PRODUCT: 8,
} as const;

export const QUOTE_IMAGE_RIGHTS_STATUS = ['manual_upload', 'verified_commercial'] as const;
export type QuoteImageRightsStatus = (typeof QUOTE_IMAGE_RIGHTS_STATUS)[number];

export const QUOTE_PRODUCT_SORTS = ['newest', 'name_asc', 'name_desc'] as const;
export type QuoteProductSort = (typeof QUOTE_PRODUCT_SORTS)[number];

export const PUBLIC_QUOTE_SORT_OPTIONS: readonly { value: QuoteProductSort; label: string }[] = [
  { value: 'name_asc', label: 'Name: A to Z' },
  { value: 'name_desc', label: 'Name: Z to A' },
  { value: 'newest', label: 'Newest First' },
] as const;

export const QUOTE_IMPORT_MODES = ['create_only', 'update_existing'] as const;
export type QuoteImportMode = (typeof QUOTE_IMPORT_MODES)[number];

export const QUOTE_IMPORT_BATCH_STATUSES = ['pending', 'previewing', 'completed', 'failed'] as const;
export type QuoteImportBatchStatus = (typeof QUOTE_IMPORT_BATCH_STATUSES)[number];

export const QUOTE_IMPORT_ROW_STATUSES = [
  'pending',
  'valid',
  'invalid',
  'applied',
  'skipped',
] as const;
export type QuoteImportRowStatus = (typeof QUOTE_IMPORT_ROW_STATUSES)[number];

export const MASTER_ATTRIBUTE_VALUE_TYPES = [
  'text',
  'number',
  'boolean',
  'select',
  'multi_select',
] as const;
export type MasterAttributeValueType = (typeof MASTER_ATTRIBUTE_VALUE_TYPES)[number];

export const TEMPLATE_FIELD_SECTIONS = ['essential', 'additional'] as const;
export type TemplateFieldSection = (typeof TEMPLATE_FIELD_SECTIONS)[number];

export const QUOTE_PRICING_DISCLOSURES = {
  PRIMARY: [
    'All displayed prices are indicative estimates/quotation prices and may vary at the time of purchase',
    'depending on prevailing market conditions, supplier pricing and product availability.',
    'Additional offers or discounts may sometimes be available during the purchase process.',
    'We follow a market-challenging quotation process to help customers explore competitive offers.',
    'Final pricing and commercial terms will be confirmed during quotation.',
  ].join(' '),
  COMPACT:
    'Indicative quotation price. Actual purchase price may vary. Additional offers may be available at purchase.',
  BASKET:
    'Your quotation is an estimate based on the available pricing information. Final pricing may change at the time of purchase, and additional offers may be available. Our team will confirm the applicable commercial terms.',
} as const;

export type QuotePricingDisclosureKey = keyof typeof QUOTE_PRICING_DISCLOSURES;

export const QUOTE_TAX_LABELS = {
  INCLUSIVE_LABEL: 'Tax Inclusive',
  INCLUSIVE_NOTE: 'Applicable taxes are included in this estimate.',
  EXCLUSIVE_LABEL: 'Taxes Extra',
  EXCLUSIVE_NOTE: 'Applicable taxes will be charged at the time of billing.',
} as const;
