const { z } = require('zod');

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid category ID');

const seoSchema = z.object({
    metaTitle: z.string().trim().min(1, 'metaTitle cannot be empty').max(70, 'metaTitle must be 70 characters or fewer'),
    metaDescription: z.string().trim().min(1, 'metaDescription cannot be empty').max(160, 'metaDescription must be 160 characters or fewer'),
    keywords: z.array(z.string().trim().min(1)).optional(),
    canonicalUrl: z.string().trim().optional(),
    ogTitle: z.string().trim().max(70, 'ogTitle must be 70 characters or fewer').optional(),
    ogDescription: z.string().trim().max(160, 'ogDescription must be 160 characters or fewer').optional(),
    ogImage: z.string().trim().optional()
}).partial();

const locationSchema = z.object({
    city: z.string().trim().optional(),
    state: z.string().trim().optional(),
    pincode: z.string().trim().optional(),
    geo: z.object({
        lat: z.number().optional(),
        lng: z.number().optional()
    }).optional()
}).optional();

const faqItemSchema = z.object({
    question: z.string().trim().min(1, 'FAQ question is required'),
    answer: z.string().trim().min(1, 'FAQ answer is required')
});

const reviewSummarySchema = z.object({
    ratingValue: z.number().min(0).max(5).optional(),
    reviewCount: z.number().int().min(0).optional()
}).optional();

const servicePayloadSchema = z.object({
    title: z.string().min(1, 'Title is required'),
    category: objectIdSchema.optional(),
    categoryId: objectIdSchema.optional(),
    shortDescription: z.string().optional(),
    description: z.string().optional(),
    seoTitle: z.string().trim().max(70, 'seoTitle must be 70 characters or fewer').optional(),
    seoDescription: z.string().trim().max(160, 'seoDescription must be 160 characters or fewer').optional(),
    seo: seoSchema.optional(),
    location: locationSchema,
    faqItems: z.array(faqItemSchema).optional(),
    reviewSummary: reviewSummarySchema,
    price: z.string().optional(),
    image: z.object({
        public_id: z.string().min(1, 'Image public_id is required'),
        secure_url: z.string().url('Invalid image URL')
    }).optional(),
    isActive: z.boolean().optional(),
    isPopular: z.boolean().optional()
});

const createServiceSchema = servicePayloadSchema.refine((data) => !!(data.category || data.categoryId), {
    message: 'Either category or categoryId is required',
    path: ['category']
});

const updateServiceSchema = servicePayloadSchema.partial();

module.exports = {
    createServiceSchema,
    updateServiceSchema
};
