import { z } from 'zod';
import { ROLES } from '../enums.js';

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

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const createAdminSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: staffPasswordSchema,
  role: z.enum([ROLES.SUPER_ADMIN, ROLES.ADMIN]).default(ROLES.ADMIN),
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
