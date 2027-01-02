import { ROLES, type Role } from './enums.js';

export const APPS = {
  SERVICEDUNIA: 'servicedunia',
  DESK: 'desk',
  QUOTE: 'quote',
  ADMIN: 'admin',
} as const;

export type AppId = (typeof APPS)[keyof typeof APPS];
export type BusinessAppId = Exclude<AppId, typeof APPS.ADMIN>;
export const BUSINESS_APP_IDS = [APPS.SERVICEDUNIA, APPS.DESK, APPS.QUOTE] as const;

export const APP_ROLES = {
  CMS_EDITOR: 'CMS_EDITOR',
  CMS_MANAGER: 'CMS_MANAGER',
  DESK_TECHNICIAN: 'DESK_TECHNICIAN',
  DESK_OPERATOR: 'DESK_OPERATOR',
  DESK_MANAGER: 'DESK_MANAGER',
  QUOTE_EDITOR: 'QUOTE_EDITOR',
  QUOTE_OPERATOR: 'QUOTE_OPERATOR',
  QUOTE_MANAGER: 'QUOTE_MANAGER',
} as const;

export type AppRole = (typeof APP_ROLES)[keyof typeof APP_ROLES];

export const PERMISSIONS = {
  ADMIN_USERS_READ: 'admin.users.read',
  ADMIN_USERS_MANAGE: 'admin.users.manage',
  ADMIN_ROLES_READ: 'admin.roles.read',
  ADMIN_AUDIT_READ: 'admin.audit.read',
  ADMIN_SETTINGS_READ: 'admin.settings.read',
  ADMIN_SETTINGS_UPDATE: 'admin.settings.update',
  SHARED_BRANDS_READ: 'shared.brands.read',
  SHARED_BRANDS_MANAGE: 'shared.brands.manage',
  SHARED_BRANDS_PUBLISH: 'shared.brands.publish',
  SHARED_REPAIR_OPTIONS_READ: 'shared.repair_options.read',
  CMS_OVERVIEW_READ: 'cms.overview.read',
  CMS_SERVICES_READ: 'cms.services.read',
  CMS_SERVICES_WRITE: 'cms.services.write',
  CMS_SERVICES_PUBLISH: 'cms.services.publish',
  CMS_CATEGORIES_READ: 'cms.categories.read',
  CMS_CATEGORIES_WRITE: 'cms.categories.write',
  CMS_CATEGORIES_PUBLISH: 'cms.categories.publish',
  CMS_BLOGS_READ: 'cms.blogs.read',
  CMS_BLOGS_WRITE: 'cms.blogs.write',
  CMS_BLOGS_PUBLISH: 'cms.blogs.publish',
  CMS_ABOUT_READ: 'cms.about.read',
  CMS_ABOUT_WRITE: 'cms.about.write',
  CMS_ABOUT_PUBLISH: 'cms.about.publish',
  CMS_INQUIRIES_READ: 'cms.inquiries.read',
  CMS_INQUIRIES_UPDATE: 'cms.inquiries.update',
  CMS_INQUIRIES_DELETE: 'cms.inquiries.delete',
  CMS_MEDIA_WRITE: 'cms.media.write',
  DESK_OVERVIEW_READ: 'desk.overview.read',
  DESK_CUSTOMERS_READ: 'desk.customers.read',
  DESK_CUSTOMERS_WRITE: 'desk.customers.write',
  DESK_DEVICES_READ: 'desk.devices.read',
  DESK_DEVICES_WRITE: 'desk.devices.write',
  DESK_JOBSHEETS_READ: 'desk.jobsheets.read',
  DESK_JOBSHEETS_CREATE: 'desk.jobsheets.create',
  DESK_JOBSHEETS_NOTES_READ: 'desk.jobsheets.notes_read',
  DESK_ESTIMATES_MANAGE: 'desk.estimates.manage',
  DESK_REPAIRS_UPDATE: 'desk.repairs.update',
  DESK_EXPENSES_READ: 'desk.expenses.read',
  DESK_EXPENSES_MANAGE: 'desk.expenses.manage',
  DESK_BILLING_READ: 'desk.billing.read',
  DESK_BILLING_MANAGE: 'desk.billing.manage',
  DESK_BILLING_REVERSE: 'desk.billing.reverse',
  DESK_DELIVERY_MANAGE: 'desk.delivery.manage',
  DESK_MODELS_READ: 'desk.models.read',
  DESK_MODELS_WRITE: 'desk.models.write',
  DESK_MODELS_PUBLISH: 'desk.models.publish',
  DESK_CONFIG_READ: 'desk.config.read',
  DESK_CONFIG_MANAGE: 'desk.config.manage',
  QUOTE_PRODUCTS_READ: 'quote.products.read',
  QUOTE_PRODUCTS_WRITE: 'quote.products.write',
  QUOTE_PRODUCTS_PRICING_READ: 'quote.products.pricing_read',
  QUOTE_PRODUCTS_PRICING_WRITE: 'quote.products.pricing_write',
  QUOTE_PRODUCTS_PUBLISH: 'quote.products.publish',
  QUOTE_CATEGORIES_READ: 'quote.categories.read',
  QUOTE_CATEGORIES_WRITE: 'quote.categories.write',
  QUOTE_CATEGORIES_PUBLISH: 'quote.categories.publish',
  QUOTE_MASTER_DATA_READ: 'quote.master_data.read',
  QUOTE_MASTER_DATA_MANAGE: 'quote.master_data.manage',
  QUOTE_RULES_READ: 'quote.rules.read',
  QUOTE_RULES_WRITE: 'quote.rules.write',
  QUOTE_RULES_PUBLISH: 'quote.rules.publish',
  QUOTE_QUOTATIONS_READ: 'quote.quotations.read',
  QUOTE_QUOTATIONS_METRICS: 'quote.quotations.metrics',
  QUOTE_QUOTATIONS_PRICE: 'quote.quotations.price',
  QUOTE_QUOTATIONS_STATUS: 'quote.quotations.status',
  QUOTE_QUOTATIONS_EXPORT: 'quote.quotations.export',
  QUOTE_IMPORTS_READ: 'quote.imports.read',
  QUOTE_IMPORTS_EXECUTE: 'quote.imports.execute',
  QUOTE_EXPORTS_READ: 'quote.exports.read',
  STOREFRONT_READ: 'quote.storefront.read',
  STOREFRONT_WRITE: 'quote.storefront.write',
  STOREFRONT_PUBLISH: 'quote.storefront.publish',
  QUOTE_MEDIA_WRITE: 'quote.media.write',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];
export const ALL_PERMISSIONS = Object.values(PERMISSIONS) as Permission[];

export interface AppRoleAssignment {
  app: BusinessAppId;
  role: AppRole;
}

export interface AppRoleMetadata {
  role: AppRole;
  app: BusinessAppId;
  label: string;
  description: string;
  permissions: readonly Permission[];
}

const P = PERMISSIONS;
const CMS_EDITOR_PERMS: readonly Permission[] = [
  P.CMS_OVERVIEW_READ, P.CMS_SERVICES_READ, P.CMS_SERVICES_WRITE, P.CMS_CATEGORIES_READ, P.CMS_CATEGORIES_WRITE,
  P.CMS_BLOGS_READ, P.CMS_BLOGS_WRITE, P.CMS_ABOUT_READ, P.CMS_ABOUT_WRITE, P.CMS_INQUIRIES_READ,
  P.CMS_MEDIA_WRITE, P.SHARED_BRANDS_READ, P.SHARED_REPAIR_OPTIONS_READ,
];
const CMS_MANAGER_PERMS: readonly Permission[] = [...CMS_EDITOR_PERMS, P.CMS_INQUIRIES_UPDATE];

const DESK_TECH_PERMS: readonly Permission[] = [
  P.DESK_OVERVIEW_READ, P.DESK_CUSTOMERS_READ, P.DESK_DEVICES_READ, P.DESK_JOBSHEETS_READ,
  P.DESK_JOBSHEETS_NOTES_READ, P.DESK_ESTIMATES_MANAGE, P.DESK_REPAIRS_UPDATE,
  P.DESK_EXPENSES_READ, P.DESK_EXPENSES_MANAGE, P.DESK_CONFIG_READ, P.SHARED_BRANDS_READ, P.SHARED_REPAIR_OPTIONS_READ,
];
const DESK_OP_PERMS: readonly Permission[] = [
  P.DESK_OVERVIEW_READ, P.DESK_CUSTOMERS_READ, P.DESK_CUSTOMERS_WRITE, P.DESK_DEVICES_READ, P.DESK_DEVICES_WRITE,
  P.DESK_JOBSHEETS_READ, P.DESK_JOBSHEETS_CREATE, P.DESK_JOBSHEETS_NOTES_READ, P.DESK_BILLING_READ,
  P.DESK_BILLING_MANAGE, P.DESK_DELIVERY_MANAGE, P.DESK_CONFIG_READ, P.SHARED_BRANDS_READ, P.SHARED_REPAIR_OPTIONS_READ,
];
const DESK_MGR_PERMS: readonly Permission[] = Array.from(
  new Set([...DESK_TECH_PERMS, ...DESK_OP_PERMS, P.DESK_MODELS_READ, P.DESK_MODELS_WRITE]),
);

const QUOTE_EDITOR_PERMS: readonly Permission[] = [
  P.STOREFRONT_READ, P.STOREFRONT_WRITE,
  P.QUOTE_PRODUCTS_READ, P.QUOTE_PRODUCTS_WRITE, P.QUOTE_CATEGORIES_READ, P.QUOTE_CATEGORIES_WRITE,
  P.QUOTE_MASTER_DATA_READ, P.QUOTE_RULES_READ, P.QUOTE_RULES_WRITE, P.QUOTE_MEDIA_WRITE, P.SHARED_BRANDS_READ,
];
const QUOTE_OPERATOR_PERMS: readonly Permission[] = [
  P.QUOTE_PRODUCTS_READ, P.QUOTE_PRODUCTS_PRICING_READ, P.QUOTE_CATEGORIES_READ, P.QUOTE_MASTER_DATA_READ,
  P.QUOTE_QUOTATIONS_READ, P.QUOTE_QUOTATIONS_METRICS, P.QUOTE_QUOTATIONS_PRICE, P.QUOTE_QUOTATIONS_STATUS,
  P.QUOTE_QUOTATIONS_EXPORT, P.SHARED_BRANDS_READ,
];
const QUOTE_MGR_PERMS: readonly Permission[] = Array.from(
  new Set([...QUOTE_EDITOR_PERMS, ...QUOTE_OPERATOR_PERMS, P.QUOTE_PRODUCTS_PRICING_WRITE]),
);

export const APP_ROLE_DEFINITIONS: Record<AppRole, AppRoleMetadata> = {
  [APP_ROLES.CMS_EDITOR]: {
    role: APP_ROLES.CMS_EDITOR, app: APPS.SERVICEDUNIA, label: 'CMS Editor',
    description: 'Create and edit Draft services, categories, blogs, and About Us; read historical inquiries.',
    permissions: CMS_EDITOR_PERMS,
  },
  [APP_ROLES.CMS_MANAGER]: {
    role: APP_ROLES.CMS_MANAGER, app: APPS.SERVICEDUNIA, label: 'CMS Manager',
    description: 'CMS Editor permissions plus historical inquiry status updates.',
    permissions: CMS_MANAGER_PERMS,
  },
  [APP_ROLES.DESK_TECHNICIAN]: {
    role: APP_ROLES.DESK_TECHNICIAN, app: APPS.DESK, label: 'Desk Technician',
    description: 'Diagnose devices, prepare estimates, send approvals, update repair lifecycle, and record job expenses.',
    permissions: DESK_TECH_PERMS,
  },
  [APP_ROLES.DESK_OPERATOR]: {
    role: APP_ROLES.DESK_OPERATOR, app: APPS.DESK, label: 'Desk Operator',
    description: 'Manage customers/devices, intake job sheets, record Non-GST billing/payments, warranty, and delivery.',
    permissions: DESK_OP_PERMS,
  },
  [APP_ROLES.DESK_MANAGER]: {
    role: APP_ROLES.DESK_MANAGER, app: APPS.DESK, label: 'Desk Manager',
    description: 'Full Desk repair, billing, and Draft device model operations (excludes reversals, refunds, and Desk config).',
    permissions: DESK_MGR_PERMS,
  },
  [APP_ROLES.QUOTE_EDITOR]: {
    role: APP_ROLES.QUOTE_EDITOR, app: APPS.QUOTE, label: 'Quote Editor',
    description: 'Create and edit Draft Smart Quote categories, products, specifications, and rules without pricing access.',
    permissions: QUOTE_EDITOR_PERMS,
  },
  [APP_ROLES.QUOTE_OPERATOR]: {
    role: APP_ROLES.QUOTE_OPERATOR, app: APPS.QUOTE, label: 'Quote Operator',
    description: 'View catalogue pricing, resolve price-awaited quotation items, issue quotations, and export PDFs.',
    permissions: QUOTE_OPERATOR_PERMS,
  },
  [APP_ROLES.QUOTE_MANAGER]: {
    role: APP_ROLES.QUOTE_MANAGER, app: APPS.QUOTE, label: 'Quote Manager',
    description: 'Catalogue editing, product pricing management, and customer quotation processing.',
    permissions: QUOTE_MGR_PERMS,
  },
};

export const ADMIN_WORKSPACE_PERMISSIONS: readonly Permission[] = [
  P.ADMIN_USERS_READ,
  P.ADMIN_ROLES_READ,
  P.ADMIN_AUDIT_READ,
  P.SHARED_BRANDS_MANAGE,
  P.ADMIN_SETTINGS_READ,
];

export interface RbacSubject {
  role?: Role | string | null;
  isActive?: boolean;
  appRoles?: ReadonlyArray<AppRoleAssignment> | null;
  effectivePermissions?: ReadonlyArray<string> | null;
}

/**
 * Resolve effective permissions strictly from SUPER_ADMIN or explicit appRoles.
 * Legacy ADMIN accounts with empty appRoles receive ZERO permissions (deny-by-default).
 */
export function resolveEffectivePermissions(subject?: RbacSubject | null): Permission[] {
  if (!subject || subject.isActive === false) return [];
  if (subject.role === ROLES.SUPER_ADMIN) return [...ALL_PERMISSIONS];
  const granted = new Set<Permission>();
  for (const assignment of subject.appRoles || []) {
    const def = APP_ROLE_DEFINITIONS[assignment.role];
    if (def && def.app === assignment.app) {
      for (const perm of def.permissions) granted.add(perm);
    }
  }
  return Array.from(granted);
}

export function getEffectivePermissionSet(subject?: RbacSubject | null): Set<string> {
  if (!subject || subject.isActive === false) return new Set();
  if (subject.role === ROLES.SUPER_ADMIN) return new Set(ALL_PERMISSIONS);
  if (Array.isArray(subject.effectivePermissions) && !Array.isArray(subject.appRoles)) {
    return new Set(subject.effectivePermissions);
  }
  return new Set(resolveEffectivePermissions(subject));
}

export function hasPermission(subject: RbacSubject | null | undefined, perm: Permission): boolean {
  return getEffectivePermissionSet(subject).has(perm);
}

export function hasAnyPermission(subject: RbacSubject | null | undefined, perms: readonly Permission[]): boolean {
  const set = getEffectivePermissionSet(subject);
  return perms.some((p) => set.has(p));
}
