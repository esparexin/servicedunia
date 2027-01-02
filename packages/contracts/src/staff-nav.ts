import { storefrontPanels } from './storefront.js';
import { APPS, PERMISSIONS, hasAnyPermission, type AppId, type Permission, type RbacSubject } from './rbac.js';

export interface StaffNavItem {
  id: string;
  label: string;
  href: string;
  group?: string;
  deskPath?: string;
  matchPrefixes: readonly string[];
  requiredPermissions: readonly Permission[];
}

export interface StaffAppSection {
  id: AppId;
  label: string;
  subtitle: string;
  isDeskOrigin?: boolean;
  entryPermissions: readonly Permission[];
  items: readonly StaffNavItem[];
}

const P = PERMISSIONS;

export const STAFF_NAVIGATION_CONFIG: readonly StaffAppSection[] = [
  {
    id: APPS.SERVICEDUNIA,
    label: 'ServiceDunia',
    subtitle: 'Website & CMS',
    entryPermissions: [
      P.CMS_OVERVIEW_READ, P.CMS_SERVICES_READ, P.CMS_CATEGORIES_READ,
      P.CMS_BLOGS_READ, P.CMS_ABOUT_READ, P.CMS_INQUIRIES_READ,
    ],
    items: [
      { id: 'overview', label: 'Overview', href: '/admin/dashboard', matchPrefixes: ['/admin/dashboard'], requiredPermissions: [P.CMS_OVERVIEW_READ] },
      { id: 'services', label: 'Services', href: '/admin/services', matchPrefixes: ['/admin/services'], requiredPermissions: [P.CMS_SERVICES_READ] },
      { id: 'categories', label: 'Service Categories', href: '/admin/categories', matchPrefixes: ['/admin/categories'], requiredPermissions: [P.CMS_CATEGORIES_READ] },
      { id: 'blogs', label: 'Blogs & Guides', href: '/admin/blogs', matchPrefixes: ['/admin/blogs'], requiredPermissions: [P.CMS_BLOGS_READ] },
      { id: 'about', label: 'About Us', href: '/admin/about', matchPrefixes: ['/admin/about'], requiredPermissions: [P.CMS_ABOUT_READ] },
      { id: 'inquiries', label: 'Inquiries', href: '/admin/inquiries', matchPrefixes: ['/admin/inquiries'], requiredPermissions: [P.CMS_INQUIRIES_READ] },
    ],
  },
  {
    id: APPS.DESK,
    label: 'ServiceDunia Desk',
    subtitle: 'Service & Repair',
    isDeskOrigin: true,
    entryPermissions: [P.DESK_JOBSHEETS_READ, P.DESK_CUSTOMERS_READ, P.DESK_MODELS_READ, P.DESK_CONFIG_MANAGE],
    items: [
      { id: 'job-sheets', label: 'Job Sheets', href: '/desk/job-sheets', deskPath: '/job-sheets', matchPrefixes: ['/desk/job-sheets'], requiredPermissions: [P.DESK_JOBSHEETS_READ] },
      { id: 'customers', label: 'Customers', href: '/desk/customers', deskPath: '/customers', matchPrefixes: ['/desk/customers'], requiredPermissions: [P.DESK_CUSTOMERS_READ] },
      { id: 'brands-models', label: 'Brands & Models', href: '/desk/config?tab=brands', deskPath: '/config?tab=brands', matchPrefixes: ['/desk/config'], requiredPermissions: [P.DESK_MODELS_READ, P.SHARED_BRANDS_MANAGE] },
      { id: 'desk-settings', label: 'Desk Settings', href: '/desk/config?tab=settings', deskPath: '/config?tab=settings', matchPrefixes: ['/desk/config?tab=settings'], requiredPermissions: [P.DESK_CONFIG_MANAGE] },
    ],
  },
  {
    id: APPS.QUOTE,
    label: 'Smart Quote',
    subtitle: 'Catalogue & Estimates',
    entryPermissions: [
      P.STOREFRONT_READ, P.QUOTE_QUOTATIONS_READ, P.QUOTE_PRODUCTS_READ, P.QUOTE_CATEGORIES_READ,
      P.QUOTE_MASTER_DATA_READ, P.QUOTE_RULES_READ, P.QUOTE_IMPORTS_READ, P.QUOTE_IMPORTS_EXECUTE, P.QUOTE_EXPORTS_READ,
    ],
    items: [
      { id: 'quotations', label: 'Quotations', href: '/admin/quotations', matchPrefixes: ['/admin/quotations'], requiredPermissions: [P.QUOTE_QUOTATIONS_READ] },
      { id: 'quote-products', label: 'Products', href: '/admin/quote-products', matchPrefixes: ['/admin/quote-products'], requiredPermissions: [P.QUOTE_PRODUCTS_READ] },
      { id: 'quote-categories', label: 'Categories', href: '/admin/quote-categories', matchPrefixes: ['/admin/quote-categories'], requiredPermissions: [P.QUOTE_CATEGORIES_READ] },
      { id: 'quote-master-data', label: 'Master Data', href: '/admin/quote-master-data', matchPrefixes: ['/admin/quote-master-data'], requiredPermissions: [P.QUOTE_MASTER_DATA_READ] },
      { id: 'quote-rules', label: 'Smart Quote Rules', href: '/admin/quote-rules', matchPrefixes: ['/admin/quote-rules'], requiredPermissions: [P.QUOTE_RULES_READ] },
      ...Object.entries(storefrontPanels).map(([key, label]) => ({
        id: 'storefront-' + key, label, group: 'Storefront', href: '/admin/storefront/' + key,
        matchPrefixes: ['/admin/storefront/' + key], requiredPermissions: [P.STOREFRONT_READ],
      })),
      { id: 'quote-imports', label: 'Bulk Import & Export', href: '/admin/quote-imports', matchPrefixes: ['/admin/quote-imports'], requiredPermissions: [P.QUOTE_IMPORTS_READ, P.QUOTE_IMPORTS_EXECUTE, P.QUOTE_EXPORTS_READ] },
    ],
  },
  {
    id: APPS.ADMIN,
    label: 'Administration',
    subtitle: 'Platform & Governance',
    entryPermissions: [P.ADMIN_USERS_READ, P.ADMIN_ROLES_READ, P.ADMIN_AUDIT_READ, P.SHARED_BRANDS_MANAGE, P.ADMIN_SETTINGS_READ],
    items: [
      { id: 'users', label: 'Users', href: '/admin/users', matchPrefixes: ['/admin/users'], requiredPermissions: [P.ADMIN_USERS_READ] },
      { id: 'roles', label: 'Roles & Permissions', href: '/admin/roles', matchPrefixes: ['/admin/roles'], requiredPermissions: [P.ADMIN_ROLES_READ] },
      { id: 'audit-logs', label: 'Audit Logs', href: '/admin/audit-logs', matchPrefixes: ['/admin/audit-logs'], requiredPermissions: [P.ADMIN_AUDIT_READ] },
      { id: 'shared-brands', label: 'Brand Management', href: '/admin/brands', matchPrefixes: ['/admin/brands'], requiredPermissions: [P.SHARED_BRANDS_MANAGE] },
      { id: 'settings', label: 'Settings', href: '/admin/settings', matchPrefixes: ['/admin/settings'], requiredPermissions: [P.ADMIN_SETTINGS_READ] },
    ],
  },
] as const;

export function getAuthorizedAppSections(subject?: RbacSubject | null): StaffAppSection[] {
  return STAFF_NAVIGATION_CONFIG.map((app) => ({
    ...app,
    items: app.items.filter((item) => hasAnyPermission(subject, item.requiredPermissions)),
  })).filter((app) => hasAnyPermission(subject, app.entryPermissions) && app.items.length > 0);
}

export function resolveStaffActiveApp(pathname: string): AppId {
  if (pathname.startsWith('/desk')) return APPS.DESK;
  for (const section of STAFF_NAVIGATION_CONFIG) {
    if (section.isDeskOrigin) continue;
    if (section.items.some((item) => item.matchPrefixes.some((p) => pathname.startsWith(p)))) {
      return section.id;
    }
  }
  return APPS.SERVICEDUNIA;
}

export function resolveDefaultStaffLandingPath(subject?: RbacSubject | null): string | null {
  const authorized = getAuthorizedAppSections(subject);
  const preferred = authorized.find((a) => !a.isDeskOrigin) || authorized[0];
  return preferred?.items[0]?.href || null;
}
