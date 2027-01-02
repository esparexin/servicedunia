import { z } from 'zod';
import { ROLES } from '../enums.js';
import { APPS, APP_ROLES, APP_ROLE_DEFINITIONS } from '../rbac.js';

export const PASSWORD_POLICY = {
  MIN_LENGTH: 15,
  MAX_UTF8_BYTES: 72,
} as const;

const utf8ByteLength = (value: string): number => new TextEncoder().encode(value).length;

export const staffPasswordSchema = z
  .string()
  .min(PASSWORD_POLICY.MIN_LENGTH, `Password must be at least ${PASSWORD_POLICY.MIN_LENGTH} characters`)
  .refine(
    (value) => utf8ByteLength(value) <= PASSWORD_POLICY.MAX_UTF8_BYTES,
    `Password must not exceed ${PASSWORD_POLICY.MAX_UTF8_BYTES} UTF-8 bytes`,
  );

const BUSINESS_APPS = [APPS.SERVICEDUNIA, APPS.DESK, APPS.QUOTE] as const;
const APP_ROLE_VALUES = Object.values(APP_ROLES) as [
  (typeof APP_ROLES)[keyof typeof APP_ROLES],
  ...(typeof APP_ROLES)[keyof typeof APP_ROLES][],
];

export const appRoleAssignmentSchema = z
  .object({
    app: z.enum(BUSINESS_APPS),
    role: z.enum(APP_ROLE_VALUES),
  })
  .refine((entry) => APP_ROLE_DEFINITIONS[entry.role]?.app === entry.app, {
    message: 'Assigned role does not belong to the specified application',
    path: ['role'],
  });

export const appRolesListSchema = z
  .array(appRoleAssignmentSchema)
  .max(12)
  .refine(
    (list) => {
      const seen = new Set<string>();
      for (const item of list) {
        const key = `${item.app}:${item.role}`;
        if (seen.has(key)) return false;
        seen.add(key);
      }
      return true;
    },
    { message: 'Duplicate application role assignment' },
  );

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const createAdminSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: staffPasswordSchema,
  role: z.enum([ROLES.SUPER_ADMIN, ROLES.ADMIN]).default(ROLES.ADMIN),
  appRoles: appRolesListSchema.optional(),
});

export const updateAdminSchema = createAdminSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type CreateAdminInput = z.infer<typeof createAdminSchema>;
export type UpdateAdminInput = z.infer<typeof updateAdminSchema>;

export const adminUserDtoSchema = z.object({
  _id: z.string().optional(),
  id: z.string().optional(),
  email: z.string().email(),
  role: z.enum([ROLES.SUPER_ADMIN, ROLES.ADMIN]),
  appRoles: z.array(appRoleAssignmentSchema).optional(),
  effectivePermissions: z.array(z.string()).optional(),
  isActive: z.boolean().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export const loginResultDtoSchema = z.object({
  token: z.string().min(1),
  data: adminUserDtoSchema,
});

export type AdminUserDto = z.infer<typeof adminUserDtoSchema>;
export type LoginResultDto = z.infer<typeof loginResultDtoSchema>;
