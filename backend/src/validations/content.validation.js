const { z } = require('zod');

const seoPayloadSchema = z
  .object({
    metaTitle: z.string().trim().min(1).max(70),
    metaDescription: z.string().trim().min(1).max(160),
    keywords: z.array(z.string().trim().min(1)).optional(),
    canonicalUrl: z.string().trim().optional(),
    ogTitle: z.string().trim().max(70).optional(),
    ogDescription: z.string().trim().max(160).optional(),
    ogImage: z.string().trim().optional(),
  })
  .partial();

const createCategorySchema = z.object({
  name: z.string().trim().min(1, 'Category name is required').max(100),
  description: z.string().trim().max(500).optional(),
  icon: z.string().trim().max(30).optional(),
  seo: seoPayloadSchema.optional(),
  isActive: z.boolean().optional(),
});

const updateCategorySchema = createCategorySchema.partial();

const createBlogSchema = z.object({
  title: z.string().trim().min(1, 'Blog title is required').max(200),
  content: z.string().trim().min(1, 'Blog content is required'),
  excerpt: z.string().trim().max(500).optional(),
  image: z.string().trim().max(500).optional(),
  isPublished: z.boolean().optional(),
  seoTitle: z.string().trim().max(70).optional(),
  seoDescription: z.string().trim().max(160).optional(),
  seo: seoPayloadSchema.optional(),
  author: z.string().trim().max(100).optional(),
});

const updateBlogSchema = createBlogSchema.partial();

const updateAboutSchema = z.object({
  description: z.string().trim().min(1, 'Description is required'),
  mission: z.string().trim().max(2000).optional(),
  vision: z.string().trim().max(2000).optional(),
  serviceArea: z.string().trim().max(500).optional(),
  image: z.string().trim().max(500).optional(),
  status: z.enum(['DRAFT', 'PUBLISHED']).optional(),
});

module.exports = {
  createCategorySchema,
  updateCategorySchema,
  createBlogSchema,
  updateBlogSchema,
  updateAboutSchema,
};
