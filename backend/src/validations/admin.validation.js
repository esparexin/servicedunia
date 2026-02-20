const { z } = require('zod');

const loginSchema = z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(1, 'Password is required')
});

const createAdminSchema = z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    role: z.enum(['SUPER_ADMIN', 'ADMIN']).default('ADMIN')
});

const updateAdminSchema = createAdminSchema.partial();

module.exports = {
    loginSchema,
    createAdminSchema,
    updateAdminSchema
};
