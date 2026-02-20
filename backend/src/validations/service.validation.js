const { z } = require('zod');

const createServiceSchema = z.object({
    title: z.string().min(1, 'Title is required'),
    category: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid category ID'),
    shortDescription: z.string().optional(),
    description: z.string().optional(),
    seoTitle: z.string().optional(),
    seoDescription: z.string().optional(),
    price: z.string().optional(),
    image: z.object({
        public_id: z.string().min(1, 'Image public_id is required'),
        secure_url: z.string().url('Invalid image URL')
    }).optional(),
    isActive: z.boolean().optional()
});

const updateServiceSchema = createServiceSchema.partial();

module.exports = {
    createServiceSchema,
    updateServiceSchema
};
