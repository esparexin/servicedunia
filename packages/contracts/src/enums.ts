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

export const SOURCES = {
  WEBSITE: 'website',
} as const;

export const LOGO_TYPES = ['headerLogo', 'footerLogo', 'favicon'] as const;
export type LogoType = (typeof LOGO_TYPES)[number];

export const SEO_LIMITS = {
  TITLE_MAX: 70,
  DESCRIPTION_MAX: 160,
} as const;
