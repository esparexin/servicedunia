import { z } from 'zod';
import { ROLES, type Role } from '../enums.js';

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const createAdminSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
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
  name?: string;
  email: string;
  role: Role;
  isActive?: boolean;
  createdAt?: string;
}

export interface LoginResultDto {
  token: string;
  data: AdminUserDto;
}
