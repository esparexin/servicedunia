import { z } from 'zod';
import { ROLES, type Role } from '../enums.js';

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

export interface AdminUserDto {
  _id?: string;
  id?: string;
  email: string;
  role: Role;
  isActive?: boolean;
  createdAt?: string;
}

export interface LoginResultDto {
  token: string;
  data: AdminUserDto;
}
