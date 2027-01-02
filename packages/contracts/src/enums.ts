export const ROLES = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN: 'ADMIN',
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const BOOKING_STATUS = {
  PENDING: 'pending',
  ASSIGNED: 'assigned',
  CONTACTED: 'contacted',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
} as const;

export type BookingStatus = (typeof BOOKING_STATUS)[keyof typeof BOOKING_STATUS];

export const ABOUT_STATUS = {
  DRAFT: 'DRAFT',
  PUBLISHED: 'PUBLISHED',
} as const;

export type AboutStatus = (typeof ABOUT_STATUS)[keyof typeof ABOUT_STATUS];

export const CONTENT_STATUS = {
  DRAFT: 'DRAFT',
  PUBLISHED: 'PUBLISHED',
  ARCHIVED: 'ARCHIVED',
} as const;

export type ContentStatus = (typeof CONTENT_STATUS)[keyof typeof CONTENT_STATUS];

export const CONTENT_TYPES = {
  BLOG: 'blog',
  KNOWLEDGE_BASE: 'knowledge_base',
  TROUBLESHOOTING: 'troubleshooting',
} as const;

export type ContentType = (typeof CONTENT_TYPES)[keyof typeof CONTENT_TYPES];

export const SOURCES = {
  WEBSITE: 'website',
} as const;

export const LOGO_TYPES = ['headerLogo', 'footerLogo', 'favicon'] as const;
export type LogoType = (typeof LOGO_TYPES)[number];

export const MEDIA_TARGETS = {
  HERO: 'hero',
  SERVICES: 'services',
  CATEGORIES: 'categories',
  ABOUT: 'about',
  BLOGS: 'blogs',
  LOCATIONS: 'locations',
  QUOTE_CATEGORIES: 'quote-categories',
  STOREFRONT: 'quote-storefront',
  QUOTE_PRODUCTS: 'quote-products',
} as const;

export type MediaTarget = (typeof MEDIA_TARGETS)[keyof typeof MEDIA_TARGETS];

export const MEDIA_LIMITS = {
  MAX_GALLERY_IMAGES: 10,
  MAX_HERO_IMAGES: 6,
  ALT_MAX: 180,
  MAX_UPLOAD_BYTES: 5 * 1024 * 1024,
} as const;

export const SEO_LIMITS = {
  TITLE_MAX: 70,
  DESCRIPTION_MAX: 160,
} as const;

export const ANALYTICS_EVENTS = {
  WHATSAPP_DIAGNOSIS_CLICK: 'whatsapp_diagnosis_click',
  PHONE_CALL_CLICK: 'phone_call_click',
  GOOGLE_MAPS_CLICK: 'google_maps_click',
  ARCHIVE_SEARCH: 'archive_search',
} as const;

export type AnalyticsEventName = (typeof ANALYTICS_EVENTS)[keyof typeof ANALYTICS_EVENTS];

export const DEVICE_TYPES = {
  LAPTOP: 'LAPTOP',
  DESKTOP: 'DESKTOP',
  MACBOOK: 'MACBOOK',
  MOTHERBOARD: 'MOTHERBOARD',
  STORAGE: 'STORAGE',
  MONITOR: 'MONITOR',
  PRINTER: 'PRINTER',
  SCANNER: 'SCANNER',
  NETWORKING: 'NETWORKING',
  CCTV: 'CCTV',
  MOBILE_PHONE: 'MOBILE_PHONE',
  OTHER: 'OTHER',
} as const;

export type DeviceType = (typeof DEVICE_TYPES)[keyof typeof DEVICE_TYPES];

export const FULFILLMENT_MODES = {
  WALK_IN: 'WALK_IN',
  DOORSTEP: 'DOORSTEP',
  PICKUP_DELIVERY: 'PICKUP_DELIVERY',
} as const;

export type FulfillmentMode = (typeof FULFILLMENT_MODES)[keyof typeof FULFILLMENT_MODES];

export const JOB_SHEET_STATUS = {
  RECEIVED: 'RECEIVED',
  DIAGNOSIS: 'DIAGNOSIS',
  AWAITING_APPROVAL: 'AWAITING_APPROVAL',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  IN_REPAIR: 'IN_REPAIR',
  TESTING: 'TESTING',
  COMPLETED: 'COMPLETED',
  READY_FOR_DELIVERY: 'READY_FOR_DELIVERY',
  RETURNED_WITHOUT_REPAIR: 'RETURNED_WITHOUT_REPAIR',
  DELIVERED: 'DELIVERED',
  CLOSED: 'CLOSED',
} as const;

export type JobSheetStatus = (typeof JOB_SHEET_STATUS)[keyof typeof JOB_SHEET_STATUS];

export const APPROVAL_STATUS = {
  NOT_REQUESTED: 'NOT_REQUESTED',
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  EXPIRED: 'EXPIRED',
  SUPERSEDED: 'SUPERSEDED',
} as const;

export type ApprovalStatus = (typeof APPROVAL_STATUS)[keyof typeof APPROVAL_STATUS];

export const APPROVAL_DECISIONS = {
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
} as const;

export type ApprovalDecision = (typeof APPROVAL_DECISIONS)[keyof typeof APPROVAL_DECISIONS];

export const AUTHORIZATION_METHODS = {
  EMAIL_LINK_CONFIRMATION: 'EMAIL_LINK_CONFIRMATION',
} as const;

export type AuthorizationMethod = (typeof AUTHORIZATION_METHODS)[keyof typeof AUTHORIZATION_METHODS];

export const NOTIFICATION_CHANNELS = {
  EMAIL: 'EMAIL',
  WHATSAPP: 'WHATSAPP',
} as const;

export type NotificationChannel = (typeof NOTIFICATION_CHANNELS)[keyof typeof NOTIFICATION_CHANNELS];

export const NOTIFICATION_DELIVERY_STATUS = {
  QUEUED: 'QUEUED',
  ACCEPTED_BY_PROVIDER: 'ACCEPTED_BY_PROVIDER',
  FAILED: 'FAILED',
  DISABLED: 'DISABLED',
} as const;

export type NotificationDeliveryStatus =
  (typeof NOTIFICATION_DELIVERY_STATUS)[keyof typeof NOTIFICATION_DELIVERY_STATUS];

export const NOTIFICATION_TEMPLATES = {
  JOB_SHEET_CONFIRMATION: 'JOB_SHEET_CONFIRMATION',
  REPAIR_APPROVAL_REQUEST: 'REPAIR_APPROVAL_REQUEST',
  APPROVAL_CONFIRMATION: 'APPROVAL_CONFIRMATION',
  REJECTION_CONFIRMATION: 'REJECTION_CONFIRMATION',
  REVISED_ESTIMATE_REQUEST: 'REVISED_ESTIMATE_REQUEST',
  REPAIR_COMPLETED: 'REPAIR_COMPLETED',
  DEVICE_DELIVERED: 'DEVICE_DELIVERED',
} as const;

export type NotificationTemplateKey = (typeof NOTIFICATION_TEMPLATES)[keyof typeof NOTIFICATION_TEMPLATES];

export const DOCUMENT_PREFIXES = {
  JOB_SHEET: 'JS',
  BILL: 'BILL',
  RECEIPT: 'RCPT',
} as const;

export type DocumentPrefix = (typeof DOCUMENT_PREFIXES)[keyof typeof DOCUMENT_PREFIXES];

export const PAYMENT_METHODS = {
  CASH: 'CASH',
  UPI: 'UPI',
} as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[keyof typeof PAYMENT_METHODS];

export const PAYMENT_TYPES = {
  ADVANCE: 'ADVANCE',
  PARTIAL: 'PARTIAL',
  FULL: 'FULL',
  CREDIT_REFUND: 'CREDIT_REFUND',
  REVERSAL: 'REVERSAL',
} as const;

export type PaymentType = (typeof PAYMENT_TYPES)[keyof typeof PAYMENT_TYPES];

export const PAYMENT_RECORD_STATUS = {
  RECORDED: 'RECORDED',
  REVERSED: 'REVERSED',
} as const;

export type PaymentRecordStatus = (typeof PAYMENT_RECORD_STATUS)[keyof typeof PAYMENT_RECORD_STATUS];

export const BILL_STATUS = {
  FINALIZED: 'FINALIZED',
  PAID: 'PAID',
} as const;

export type BillStatus = (typeof BILL_STATUS)[keyof typeof BILL_STATUS];

export const NON_GST_NOTICE = 'Non-GST Bill — No GST is charged or collected on this document.';

export const PAGINATION_DEFAULTS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
  PAGE_SIZE_OPTIONS: [10, 20, 50, 100] as const,
} as const;

export const PUBLICATION_ENTITY_TYPES = {
  SERVICE: 'SERVICE',
  CATEGORY: 'CATEGORY',
  BLOG: 'BLOG',
  BRAND: 'BRAND',
  DEVICE_MODEL: 'DEVICE_MODEL',
  ABOUT: 'ABOUT',
  QUOTE_CATEGORY: 'QUOTE_CATEGORY',
  STOREFRONT: 'STOREFRONT',
  QUOTE_PRODUCT: 'QUOTE_PRODUCT',
  QUOTE_COMPATIBILITY_RULE: 'QUOTE_COMPATIBILITY_RULE',
} as const;

export type PublicationEntityType =
  (typeof PUBLICATION_ENTITY_TYPES)[keyof typeof PUBLICATION_ENTITY_TYPES];
