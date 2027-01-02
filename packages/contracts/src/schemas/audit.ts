import { z } from 'zod';
import { APPS, APP_ROLES } from '../rbac.js';
import { objectIdSchema } from './common.js';

export const AUDIT_OUTCOMES = {
  SUCCESS: 'SUCCESS',
  DENIED: 'DENIED',
  FAILURE: 'FAILURE',
} as const;

export type AuditOutcome = (typeof AUDIT_OUTCOMES)[keyof typeof AUDIT_OUTCOMES];

export const AUDIT_ACTION_TYPES = {
  USER_CREATE: 'USER_CREATE',
  USER_UPDATE: 'USER_UPDATE',
  USER_DELETE: 'USER_DELETE',
  AUTH_DENIED: 'AUTH_DENIED',
  SETTINGS_UPDATE: 'SETTINGS_UPDATE',
  BRAND_LOGO_UPLOAD: 'BRAND_LOGO_UPLOAD',
  DESK_CONFIG_UPDATE: 'DESK_CONFIG_UPDATE',
  BILLING_REVERSE: 'BILLING_REVERSE',
  BILLING_CREDIT_REFUND: 'BILLING_CREDIT_REFUND',
  INQUIRY_STATUS_UPDATE: 'INQUIRY_STATUS_UPDATE',
  INQUIRY_DELETE: 'INQUIRY_DELETE',
  QUOTE_MASTER_DATA_MUTATION: 'QUOTE_MASTER_DATA_MUTATION',
  QUOTE_IMPORT_CONFIRM: 'QUOTE_IMPORT_CONFIRM',
  QUOTATION_PRICE_RESOLVE: 'QUOTATION_PRICE_RESOLVE',
  QUOTATION_STATUS_UPDATE: 'QUOTATION_STATUS_UPDATE',
  PUBLICATION_STATUS_CHANGE: 'PUBLICATION_STATUS_CHANGE',
} as const;

export type AuditActionType = (typeof AUDIT_ACTION_TYPES)[keyof typeof AUDIT_ACTION_TYPES];

const APP_ID_VALUES = [APPS.SERVICEDUNIA, APPS.DESK, APPS.QUOTE, APPS.ADMIN] as const;
const AUDIT_OUTCOME_VALUES = [AUDIT_OUTCOMES.SUCCESS, AUDIT_OUTCOMES.DENIED, AUDIT_OUTCOMES.FAILURE] as const;
const AUDIT_ACTION_VALUES = Object.values(AUDIT_ACTION_TYPES) as [AuditActionType, ...AuditActionType[]];

export const auditLogDtoSchema = z.object({
  id: z.string(),
  actorId: z.string().nullable(),
  actorEmail: z.string(),
  actorRole: z.string().optional(),
  app: z.enum(APP_ID_VALUES),
  action: z.string(),
  resourceType: z.string(),
  resourceId: z.string().nullable().optional(),
  summary: z.string(),
  outcome: z.enum(AUDIT_OUTCOME_VALUES),
  metadata: z.record(z.string(), z.unknown()).optional(),
  requestId: z.string().optional(),
  createdAt: z.string(),
});

export type AuditLogDto = z.infer<typeof auditLogDtoSchema>;

export const auditLogListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    app: z.enum(APP_ID_VALUES).optional(),
    action: z.enum(AUDIT_ACTION_VALUES).optional(),
    outcome: z.enum(AUDIT_OUTCOME_VALUES).optional(),
    q: z.string().trim().max(100).optional(),
  })
  .strict();

export type AuditLogListQuery = z.input<typeof auditLogListQuerySchema>;

export const paginatedAuditLogResponseSchema = z.object({
  items: z.array(auditLogDtoSchema),
  pagination: z.object({
    page: z.number().int().min(1),
    limit: z.number().int().min(1),
    total: z.number().int().min(0),
    pages: z.number().int().min(1),
  }),
});

export type PaginatedAuditLogResponse = z.infer<typeof paginatedAuditLogResponseSchema>;

const APP_ROLE_VALUES = Object.values(APP_ROLES) as [
  (typeof APP_ROLES)[keyof typeof APP_ROLES],
  ...(typeof APP_ROLES)[keyof typeof APP_ROLES][],
];

export const roleDefinitionDtoSchema = z.object({
  role: z.enum(APP_ROLE_VALUES),
  app: z.enum([APPS.SERVICEDUNIA, APPS.DESK, APPS.QUOTE]),
  label: z.string(),
  description: z.string(),
  permissions: z.array(z.string()),
});

export const rolesMatrixResponseSchema = z.object({
  superAdminRole: z.string(),
  roles: z.array(roleDefinitionDtoSchema),
  allPermissions: z.array(z.string()),
});

export type RolesMatrixResponse = z.infer<typeof rolesMatrixResponseSchema>;

export const adminAuditLogFilterIdSchema = objectIdSchema;
