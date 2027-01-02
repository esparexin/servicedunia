import { APPS, PERMISSIONS, type AppId, type Permission } from './rbac.js';
import { AUDIT_ACTION_TYPES, AUDIT_OUTCOMES, type AuditActionType, type AuditOutcome } from './schemas/audit.js';

export type PermissionAccessLevel = 'read' | 'draft_write' | 'write' | 'restricted';

export interface PermissionDisplayMeta {
  group: string;
  label: string;
  accessLevel: PermissionAccessLevel;
  description: string;
}

const P = PERMISSIONS;
const m = (
  group: string,
  label: string,
  accessLevel: PermissionAccessLevel,
  description: string,
): PermissionDisplayMeta => ({ group, label, accessLevel, description });

export const ACCESS_LEVEL_LABELS: Record<PermissionAccessLevel, string> = {
  read: 'View Only',
  draft_write: 'Draft Edit',
  write: 'Manage',
  restricted: 'Owner Only',
};

export const PERMISSION_METADATA: Record<Permission, PermissionDisplayMeta> = {
  [P.ADMIN_USERS_READ]: m('Users & Access', 'View staff accounts', 'restricted', 'View team users and assigned application roles.'),
  [P.ADMIN_USERS_MANAGE]: m('Users & Access', 'Create & edit staff users', 'restricted', 'Create, update roles, deactivate, or remove staff users.'),
  [P.ADMIN_ROLES_READ]: m('Users & Access', 'View roles & permissions', 'restricted', 'View fixed application roles and permission matrix.'),
  [P.ADMIN_AUDIT_READ]: m('Security & Logs', 'View audit logs', 'restricted', 'Inspect redacted security and sensitive action logs.'),
  [P.ADMIN_SETTINGS_READ]: m('Platform Settings', 'View business settings', 'restricted', 'View business profile, coverage maps, SEO, and integrations.'),
  [P.ADMIN_SETTINGS_UPDATE]: m('Platform Settings', 'Update business settings', 'restricted', 'Modify business details, branding, maps, and SEO config.'),

  [P.SHARED_BRANDS_READ]: m('Shared Brand Registry', 'Select shared brands', 'read', 'Read active brand options inside CMS, Desk, and Smart Quote.'),
  [P.SHARED_BRANDS_MANAGE]: m('Shared Brand Registry', 'Manage brand registry', 'restricted', 'Create or update shared brands, model families, and Desk visibility.'),
  [P.SHARED_BRANDS_PUBLISH]: m('Shared Brand Registry', 'Publish/archive website brands', 'restricted', 'Control whether brand pages go live or are archived on the public website.'),
  [P.SHARED_REPAIR_OPTIONS_READ]: m('Shared Brand Registry', 'Read repair symptom options', 'read', 'Read active brands and symptom presets inside Service forms.'),

  [P.CMS_OVERVIEW_READ]: m('Website Overview', 'View CMS summary metrics', 'read', 'View high-level ServiceDunia website counts.'),
  [P.CMS_SERVICES_READ]: m('Services & Categories', 'View services', 'read', 'Browse Draft, Published, and Archived repair services.'),
  [P.CMS_SERVICES_WRITE]: m('Services & Categories', 'Create & edit Draft services', 'draft_write', 'Create or edit Draft services and delete un-published Drafts.'),
  [P.CMS_SERVICES_PUBLISH]: m('Services & Categories', 'Publish & feature services', 'restricted', 'Publish, unpublish, archive, or mark services as Popular.'),
  [P.CMS_CATEGORIES_READ]: m('Services & Categories', 'View service categories', 'read', 'Browse website service categories.'),
  [P.CMS_CATEGORIES_WRITE]: m('Services & Categories', 'Create & edit Draft categories', 'draft_write', 'Create, edit, or delete Draft service categories.'),
  [P.CMS_CATEGORIES_PUBLISH]: m('Services & Categories', 'Publish/archive categories', 'restricted', 'Publish, unpublish, archive, or change navbar visibility.'),
  [P.CMS_BLOGS_READ]: m('Content & Knowledge Base', 'View blogs & guides', 'read', 'View and preview Draft, Published, and Archived articles.'),
  [P.CMS_BLOGS_WRITE]: m('Content & Knowledge Base', 'Create & edit Draft guides', 'draft_write', 'Author and edit Draft blogs or troubleshooting guides.'),
  [P.CMS_BLOGS_PUBLISH]: m('Content & Knowledge Base', 'Publish & archive guides', 'restricted', 'Publish, unpublish, or archive public articles and guides.'),
  [P.CMS_ABOUT_READ]: m('Company Info', 'View About Us page copy', 'read', 'View company profile, mission, vision, and gallery.'),
  [P.CMS_ABOUT_WRITE]: m('Company Info', 'Edit Draft About Us copy', 'draft_write', 'Edit About Us content while in Draft status.'),
  [P.CMS_ABOUT_PUBLISH]: m('Company Info', 'Publish About Us page', 'restricted', 'Publish or edit live About Us content.'),
  [P.CMS_INQUIRIES_READ]: m('Historical Inquiries', 'View historical inquiries', 'read', 'View legacy customer contact/booking inquiries.'),
  [P.CMS_INQUIRIES_UPDATE]: m('Historical Inquiries', 'Update inquiry status', 'write', 'Update follow-up status on historical customer inquiries.'),
  [P.CMS_INQUIRIES_DELETE]: m('Historical Inquiries', 'Delete historical inquiries', 'restricted', 'Permanently delete historical inquiry records.'),
  [P.CMS_MEDIA_WRITE]: m('Content & Knowledge Base', 'Upload website images', 'write', 'Upload and clean up CMS images in permitted folders.'),

  [P.DESK_OVERVIEW_READ]: m('Desk Overview', 'View Desk summary counts', 'read', 'View active job sheets and pending approval counts.'),
  [P.DESK_CUSTOMERS_READ]: m('Customers & Devices', 'View customers', 'read', 'Search and view Service Desk customer directory.'),
  [P.DESK_CUSTOMERS_WRITE]: m('Customers & Devices', 'Register & edit customers', 'write', 'Register customers and update verified contact info.'),
  [P.DESK_DEVICES_READ]: m('Customers & Devices', 'View customer devices', 'read', 'View devices linked to customer profiles.'),
  [P.DESK_DEVICES_WRITE]: m('Customers & Devices', 'Register customer devices', 'write', 'Add serial/device entries during job sheet intake.'),
  [P.DESK_JOBSHEETS_READ]: m('Job Sheets & Repairs', 'View job sheets', 'read', 'View assigned/active Service Desk job sheets and statuses.'),
  [P.DESK_JOBSHEETS_CREATE]: m('Job Sheets & Repairs', 'Create job sheets & links', 'write', 'Intake new job sheets and reissue customer tracking links.'),
  [P.DESK_JOBSHEETS_NOTES_READ]: m('Job Sheets & Repairs', 'View internal staff notes', 'read', 'View private intake and bench technician notes.'),
  [P.DESK_ESTIMATES_MANAGE]: m('Job Sheets & Repairs', 'Save estimates & approvals', 'write', 'Record diagnosis, build repair estimates, and send approval links.'),
  [P.DESK_REPAIRS_UPDATE]: m('Job Sheets & Repairs', 'Update repair stages', 'write', 'Update repair lifecycle, QA notes, returns, and repeat repairs.'),
  [P.DESK_EXPENSES_READ]: m('Internal Spare Expenses', 'View spare purchase costs', 'read', 'View internal spare-parts purchase costs (hidden from receipts).'),
  [P.DESK_EXPENSES_MANAGE]: m('Internal Spare Expenses', 'Record spare expenses', 'write', 'Add or remove internal spare-part purchase cost entries.'),
  [P.DESK_BILLING_READ]: m('Billing & Payments', 'View Non-GST bills & receipts', 'read', 'View customer bills, advance/payment receipts, and balance due.'),
  [P.DESK_BILLING_MANAGE]: m('Billing & Payments', 'Finalize bills & collect payments', 'write', 'Finalize Non-GST bills and record Cash/UPI payments.'),
  [P.DESK_BILLING_REVERSE]: m('Billing & Payments', 'Reverse payments & issue refunds', 'restricted', 'Reverse recorded receipts or refund customer credit (Owner only).'),
  [P.DESK_DELIVERY_MANAGE]: m('Warranty & Delivery', 'Save warranty & deliver device', 'write', 'Configure repair warranty and close delivered job sheets.'),
  [P.DESK_MODELS_READ]: m('Repair Models Registry', 'View repair device models', 'read', 'View supported laptop/device repair models.'),
  [P.DESK_MODELS_WRITE]: m('Repair Models Registry', 'Create & edit Draft models', 'draft_write', 'Create and edit Draft device model entries.'),
  [P.DESK_MODELS_PUBLISH]: m('Repair Models Registry', 'Publish/archive repair models', 'restricted', 'Publish, unpublish, or archive public device model pages.'),
  [P.DESK_CONFIG_READ]: m('Desk Configuration', 'View Desk presets & notices', 'read', 'Read intake condition/symptom presets and payment methods.'),
  [P.DESK_CONFIG_MANAGE]: m('Desk Configuration', 'Update Desk configuration', 'restricted', 'Modify Desk defaults, warranty days, and Non-GST notices.'),

  [P.QUOTE_PRODUCTS_READ]: m('Product Catalogue', 'View products & specs', 'read', 'Browse Smart Quote product catalogue and specifications.'),
  [P.QUOTE_PRODUCTS_WRITE]: m('Product Catalogue', 'Create & edit Draft products', 'draft_write', 'Create/edit Draft products, variants, specs, and relationships.'),
  [P.QUOTE_PRODUCTS_PRICING_READ]: m('Pricing & Commercials', 'View product MRP & offer prices', 'read', 'View MRP, offer price, and effective unit pricing columns.'),
  [P.QUOTE_PRODUCTS_PRICING_WRITE]: m('Pricing & Commercials', 'Edit product pricing & discounts', 'write', 'Set or update product/variant MRP, offer price, and discounts.'),
  [P.QUOTE_PRODUCTS_PUBLISH]: m('Product Catalogue', 'Publish & archive products', 'restricted', 'Publish, unpublish, or archive Smart Quote products.'),
  [P.QUOTE_CATEGORIES_READ]: m('Catalogue Categories', 'View Smart Quote categories', 'read', 'Browse hierarchical Smart Quote categories and attributes.'),
  [P.QUOTE_CATEGORIES_WRITE]: m('Catalogue Categories', 'Create & edit Draft categories', 'draft_write', 'Create and edit Draft Smart Quote categories.'),
  [P.QUOTE_CATEGORIES_PUBLISH]: m('Catalogue Categories', 'Publish/archive categories', 'restricted', 'Publish, unpublish, archive, or delete Smart Quote categories.'),
  [P.QUOTE_MASTER_DATA_READ]: m('Master Data & Rules', 'View templates, units & models', 'read', 'Read form templates, attributes, units, and product models.'),
  [P.QUOTE_MASTER_DATA_MANAGE]: m('Master Data & Rules', 'Modify master data & templates', 'restricted', 'Create, update, duplicate, or delete form templates and master data.'),
  [P.QUOTE_RULES_READ]: m('Master Data & Rules', 'View Smart Quote rules', 'read', 'Inspect compatibility and accessory recommendation rules.'),
  [P.QUOTE_RULES_WRITE]: m('Master Data & Rules', 'Create & edit Draft rules', 'draft_write', 'Author and edit Draft Smart Quote compatibility rules.'),
  [P.QUOTE_RULES_PUBLISH]: m('Master Data & Rules', 'Publish & delete rules', 'restricted', 'Publish, unpublish, or delete Smart Quote rules.'),
  [P.QUOTE_QUOTATIONS_READ]: m('Customer Quotations', 'View quotation requests', 'read', 'View submitted customer quotation requests and items.'),
  [P.QUOTE_QUOTATIONS_METRICS]: m('Customer Quotations', 'View quotation totals & metrics', 'read', 'View total requests, issued count, and quotation value totals.'),
  [P.QUOTE_QUOTATIONS_PRICE]: m('Customer Quotations', 'Resolve price-awaited items', 'write', 'Assign quoted prices or mark unavailable items on requests.'),
  [P.QUOTE_QUOTATIONS_STATUS]: m('Customer Quotations', 'Update quotation status', 'write', 'Issue, deliver, or reject quotation requests.'),
  [P.QUOTE_QUOTATIONS_EXPORT]: m('Customer Quotations', 'Download quotation PDFs', 'write', 'Generate and download PDF quotation documents.'),
  [P.QUOTE_IMPORTS_READ]: m('Bulk Import & Export', 'View CSV import batches', 'restricted', 'Inspect past catalogue import runs and error reports.'),
  [P.QUOTE_IMPORTS_EXECUTE]: m('Bulk Import & Export', 'Run CSV bulk imports', 'restricted', 'Preview and commit CSV bulk catalogue imports.'),
  [P.QUOTE_EXPORTS_READ]: m('Bulk Import & Export', 'Export catalogue CSV', 'restricted', 'Export Smart Quote catalogue data to CSV.'),
  [P.STOREFRONT_READ]: m('Storefront', 'View storefront', 'read', 'Inspect presentation and previews.'),
  [P.STOREFRONT_WRITE]: m('Storefront', 'Edit drafts', 'draft_write', 'Arrange storefront sections and save drafts.'),
  [P.STOREFRONT_PUBLISH]: m('Storefront', 'Publish storefront', 'restricted', 'Publish or withdraw storefront sections.'),
  [P.QUOTE_MEDIA_WRITE]: m('Product Catalogue', 'Upload product images', 'write', 'Upload Smart Quote product and category images.'),
};

export function getPermissionMetadata(permission: string): PermissionDisplayMeta {
  const found = PERMISSION_METADATA[permission as Permission];
  return found || m('Other', permission, 'read', 'System permission.');
}

export const APP_DISPLAY_NAMES: Record<AppId, string> = {
  [APPS.SERVICEDUNIA]: 'ServiceDunia',
  [APPS.DESK]: 'ServiceDunia Desk',
  [APPS.QUOTE]: 'Smart Quote',
  [APPS.ADMIN]: 'Administration',
};

export const AUDIT_OUTCOME_LABELS: Record<AuditOutcome, string> = {
  [AUDIT_OUTCOMES.SUCCESS]: 'Success',
  [AUDIT_OUTCOMES.DENIED]: 'Blocked',
  [AUDIT_OUTCOMES.FAILURE]: 'Failed',
};

export const AUDIT_ACTION_METADATA: Record<AuditActionType, { label: string; description: string }> = {
  [AUDIT_ACTION_TYPES.USER_CREATE]: { label: 'Staff Account Created', description: 'New staff user account created.' },
  [AUDIT_ACTION_TYPES.USER_UPDATE]: { label: 'Staff Account Updated', description: 'Staff role, active status, or credentials changed.' },
  [AUDIT_ACTION_TYPES.USER_DELETE]: { label: 'Staff Account Removed', description: 'Staff user access deleted.' },
  [AUDIT_ACTION_TYPES.AUTH_DENIED]: { label: 'Access Blocked (403)', description: 'Request blocked by deny-by-default authorization.' },
  [AUDIT_ACTION_TYPES.SETTINGS_UPDATE]: { label: 'Business Settings Updated', description: 'Platform business/SEO/map settings changed.' },
  [AUDIT_ACTION_TYPES.BRAND_LOGO_UPLOAD]: { label: 'Brand Logo Uploaded', description: 'Header, footer, or favicon logo updated.' },
  [AUDIT_ACTION_TYPES.DESK_CONFIG_UPDATE]: { label: 'Desk Settings Updated', description: 'Service Desk defaults or presets updated.' },
  [AUDIT_ACTION_TYPES.BILLING_REVERSE]: { label: 'Payment Reversed', description: 'Immutable ledger reversal recorded for a receipt.' },
  [AUDIT_ACTION_TYPES.BILLING_CREDIT_REFUND]: { label: 'Customer Credit Refunded', description: 'Advance credit refunded to customer.' },
  [AUDIT_ACTION_TYPES.INQUIRY_STATUS_UPDATE]: { label: 'Inquiry Status Changed', description: 'Historical inquiry status updated.' },
  [AUDIT_ACTION_TYPES.INQUIRY_DELETE]: { label: 'Historical Inquiry Deleted', description: 'Historical inquiry permanently removed.' },
  [AUDIT_ACTION_TYPES.QUOTE_MASTER_DATA_MUTATION]: { label: 'Master Data Changed', description: 'Unit, attribute, model, or form template modified.' },
  [AUDIT_ACTION_TYPES.QUOTE_IMPORT_CONFIRM]: { label: 'CSV Import Committed', description: 'Bulk product import applied to catalogue.' },
  [AUDIT_ACTION_TYPES.QUOTATION_PRICE_RESOLVE]: { label: 'Quotation Pricing Resolved', description: 'Price-awaited items quoted by operator.' },
  [AUDIT_ACTION_TYPES.QUOTATION_STATUS_UPDATE]: { label: 'Quotation Status Updated', description: 'Quotation transitioned between states.' },
  [AUDIT_ACTION_TYPES.PUBLICATION_STATUS_CHANGE]: { label: 'Publication Status Changed', description: 'Content publication state changed.' },
};

export function getAuditActionLabel(action: string): string {
  return AUDIT_ACTION_METADATA[action as AuditActionType]?.label || action;
}
