require('dotenv').config();
const { connectDB, disconnectDB } = require('../config/db');
const slugify = require('slugify');

const Category = require('../models/category.model');
const Service = require('../models/service.model');
const Blog = require('../models/blog.model');
const Admin = require('../models/admin.model');
const {
  LOCATION,
  KEYWORDS_BASE,
  categoriesSeed,
  servicesSeed,
  blogsSeed,
} = require('./data/macherlaSeoData');

const uniqueKeywords = (keywords) => [...new Set(keywords.map((k) => k.trim().toLowerCase()).filter(Boolean))];

const buildSeo = ({ title, description, canonicalUrl, keywords, ogImage }) => ({
  metaTitle: title.slice(0, 70),
  metaDescription: description.slice(0, 160),
  keywords: uniqueKeywords([...KEYWORDS_BASE, ...keywords]),
  canonicalUrl,
  ogTitle: title.slice(0, 70),
  ogDescription: description.slice(0, 160),
  ogImage: ogImage || '',
});

const upsertCategory = async (categoryInput) => {
  const seoTitle = `${categoryInput.name} in Macherla`;
  return Category.findOneAndUpdate(
    { slug: categoryInput.slug },
    {
      name: categoryInput.name,
      slug: categoryInput.slug,
      description: categoryInput.description,
      icon: categoryInput.icon,
      isActive: true,
      seo: buildSeo({
        title: seoTitle,
        description: categoryInput.description,
        canonicalUrl: `/services/${categoryInput.slug}`,
        keywords: [categoryInput.name, `${categoryInput.name} near macherla`, 'local service'],
      }),
    },
    { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true },
  );
};

const upsertService = async (serviceInput, categoryId, adminId) => {
  const slug = slugify(serviceInput.title, { lower: true, strict: true });
  const canonicalUrl = `/services/${serviceInput.categorySlug}/${slug}`;
  const seoTitle = `${serviceInput.title} | ServiceDunia`;
  const seoDescription = serviceInput.shortDescription;

  const payload = {
    title: serviceInput.title,
    slug,
    category: categoryId,
    shortDescription: serviceInput.shortDescription,
    description: serviceInput.description,
    price: serviceInput.price,
    isPopular: serviceInput.isPopular,
    isActive: true,
    createdBy: adminId || undefined,
    location: { ...LOCATION },
    faqItems: serviceInput.faqItems,
    reviewSummary: { ratingValue: 4.8, reviewCount: 25 },
    seoTitle,
    seoDescription,
    seo: buildSeo({ title: seoTitle, description: seoDescription, canonicalUrl, keywords: serviceInput.keywords }),
  };

  const existing = await Service.findOne({ slug });
  if (existing) {
    Object.assign(existing, payload);
    await existing.save();
    return { action: 'updated', slug };
  }

  await Service.create(payload);
  return { action: 'created', slug };
};

const upsertBlog = async (blogInput) => {
  const slug = slugify(blogInput.title, { lower: true, strict: true });
  const seoTitle = `${blogInput.title} | ServiceDunia Macherla`;
  const seoDescription = blogInput.excerpt;
  const payload = {
    title: blogInput.title,
    slug,
    excerpt: blogInput.excerpt,
    content: blogInput.content,
    isPublished: true,
    author: 'ServiceDunia Team',
    seoTitle,
    seoDescription,
    faqItems: [],
    reviewSummary: undefined,
    seo: buildSeo({ title: seoTitle, description: seoDescription, canonicalUrl: `/blog/${slug}`, keywords: blogInput.keywords }),
  };

  const existing = await Blog.findOne({ slug });
  if (existing) {
    Object.assign(existing, payload);
    await existing.save();
    return { action: 'updated', slug };
  }

  await Blog.create(payload);
  return { action: 'created', slug };
};

const run = async () => {
  await connectDB();
  console.log('Connected to MongoDB');

  const defaultAdmin = await Admin.findOne({}).select('_id').lean();
  const adminId = defaultAdmin ? defaultAdmin._id : null;

  const categoryMap = new Map();
  for (const categoryInput of categoriesSeed) {
    const category = await upsertCategory(categoryInput);
    categoryMap.set(categoryInput.slug, category._id);
  }

  let createdServices = 0;
  let updatedServices = 0;
  for (const serviceInput of servicesSeed) {
    const categoryId = categoryMap.get(serviceInput.categorySlug);
    if (!categoryId) throw new Error(`Missing category for ${serviceInput.title}`);
    const result = await upsertService(serviceInput, categoryId, adminId);
    if (result.action === 'created') createdServices += 1;
    if (result.action === 'updated') updatedServices += 1;
  }

  let createdBlogs = 0;
  let updatedBlogs = 0;
  for (const blogInput of blogsSeed) {
    const result = await upsertBlog(blogInput);
    if (result.action === 'created') createdBlogs += 1;
    if (result.action === 'updated') updatedBlogs += 1;
  }

  console.log('Macherla SEO seed complete');
  console.log({ categories: categoriesSeed.length, createdServices, updatedServices, createdBlogs, updatedBlogs });
};

if (require.main === module) {
  run()
    .catch((error) => {
      console.error('Seed failed:', error.message);
      process.exitCode = 1;
    })
    .finally(async () => {
      await disconnectDB();
    });
}

module.exports = { run };
