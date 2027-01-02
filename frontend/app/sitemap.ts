import type { MetadataRoute } from 'next';
import { API_ENDPOINTS, BUSINESS_SETTINGS, CONTENT_STATUS, ERROR_CODES } from '@servicedunia/contracts';
import { PublicApiError, fetchPublicResource, getPublicCacheEpoch, isBuildPhase } from '@/lib/public-cache';

export const dynamic = 'force-dynamic';
const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

type SitemapCategory = { slug: string; status?: string; isActive?: boolean; isArchived?: boolean; updatedAt?: string };
type SitemapService = {
  slug: string;
  status?: string;
  isActive?: boolean;
  isArchived?: boolean;
  updatedAt?: string;
  category?: { slug?: string; status?: string; isActive?: boolean; isArchived?: boolean };
};
type SitemapBlog = { slug: string; status?: string; isPublished?: boolean; isArchived?: boolean; updatedAt?: string; createdAt?: string };
type SitemapBrand = { slug: string; publicStatus?: string; updatedAt?: string };
type SitemapSettings = { updatedAt?: string; serviceAreas?: Array<{ slug?: string; status?: string }> };
type SitemapQuoteProductList = { items?: Array<{ slug: string; updatedAt?: string }>; total?: number };
type SitemapQuoteCategoryList = { items?: Array<{ slug: string; updatedAt?: string }>; total?: number };

type SitemapSnapshot = {
  categories?: SitemapCategory[];
  services?: SitemapService[];
  blogs?: SitemapBlog[];
  brands?: SitemapBrand[];
  settings?: SitemapSettings;
  quoteCategories?: SitemapQuoteCategoryList;
  quoteProducts?: SitemapQuoteProductList;
};

let lastKnownSnapshot: SitemapSnapshot = {};
let lastKnownEpoch = -1;

function isPublishedItem(item: { status?: string; isActive?: boolean; isPublished?: boolean; isArchived?: boolean }) {
  if (item.status) return item.status === CONTENT_STATUS.PUBLISHED;
  return Boolean((item.isActive ?? item.isPublished) && !item.isArchived);
}

function fetchSitemapJson<T>(endpoint: string, tag: string) {
  return fetchPublicResource<{ data?: T }>(`${API_BASE}${endpoint}`, {
    cacheKey: `sitemap:${endpoint}`,
    tags: [tag],
  }).then((res) => res.payload);
}

async function fetchAllSitemapQuoteProducts(): Promise<{ data?: SitemapQuoteProductList }> {
  const items: Array<{ slug: string; updatedAt?: string }> = [];
  let offset = 0;
  let total = 0;
  while (true) {
    const page = await fetchSitemapJson<SitemapQuoteProductList>(
      `${API_ENDPOINTS.PUBLIC.QUOTE_PRODUCTS}?limit=100&offset=${offset}`,
      'quote-products',
    );
    const batch = page?.data?.items || [];
    total = page?.data?.total ?? batch.length;
    items.push(...batch);
    if (batch.length === 0 || items.length >= total) break;
    offset += batch.length;
  }
  return { data: { items, total } };
}

function resolveSection<K extends keyof SitemapSnapshot>(
  result: PromiseSettledResult<{ data?: SitemapSnapshot[K] }>,
  key: K,
  fallbackValue: NonNullable<SitemapSnapshot[K]>,
): NonNullable<SitemapSnapshot[K]> {
  if (result.status === 'fulfilled') {
    const val = (result.value?.data ?? fallbackValue) as NonNullable<SitemapSnapshot[K]>;
    lastKnownSnapshot[key] = val;
    return val;
  }
  const cached = lastKnownSnapshot[key];
  if (cached !== undefined) {
    return cached as NonNullable<SitemapSnapshot[K]>;
  }
  if (!isBuildPhase()) {
    throw new PublicApiError(`Sitemap upstream unavailable for ${String(key)}`, 503, ERROR_CODES.SERVICE_UNAVAILABLE);
  }
  return fallbackValue;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = BUSINESS_SETTINGS.domain;
  const fallbackDate = new Date();
  const staticPages: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${base}/services`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${base}/quote`, changeFrequency: 'weekly', priority: 0.85 },
    { url: `${base}/about`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${base}/contact`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${base}/blog`, changeFrequency: 'weekly', priority: 0.8 },
  ];

  const epoch = getPublicCacheEpoch();
  if (lastKnownEpoch !== epoch) {
    lastKnownSnapshot = {};
    lastKnownEpoch = epoch;
  }

  const [catSettled, svcSettled, blogSettled, brandSettled, settingsSettled, quoteCatSettled, quoteSettled] = await Promise.allSettled([
    fetchSitemapJson<SitemapCategory[]>(API_ENDPOINTS.PUBLIC.CATEGORIES, 'categories'),
    fetchSitemapJson<SitemapService[]>(API_ENDPOINTS.PUBLIC.SERVICES, 'services'),
    fetchSitemapJson<SitemapBlog[]>(API_ENDPOINTS.PUBLIC.BLOGS, 'blogs'),
    fetchSitemapJson<SitemapBrand[]>(API_ENDPOINTS.PUBLIC.BRANDS, 'brands'),
    fetchSitemapJson<SitemapSettings>(API_ENDPOINTS.PUBLIC.SETTINGS_LOGO, 'settings'),
    fetchSitemapJson<SitemapQuoteCategoryList>(API_ENDPOINTS.PUBLIC.QUOTE_CATEGORIES, 'quote-categories'),
    fetchAllSitemapQuoteProducts(),
  ]);

  const categories = resolveSection(catSettled, 'categories', []);
  const services = resolveSection(svcSettled, 'services', []);
  const blogs = resolveSection(blogSettled, 'blogs', []);
  const brands = resolveSection(brandSettled, 'brands', []);
  const settings = resolveSection(settingsSettled, 'settings', {});
  const quoteCategories = resolveSection(quoteCatSettled, 'quoteCategories', { items: [] });
  const quoteProducts = resolveSection(quoteSettled, 'quoteProducts', { items: [] });

  const settingsUpdated = settings.updatedAt ? new Date(settings.updatedAt) : undefined;
  const categoryPages: MetadataRoute.Sitemap = categories
    .filter((c) => isPublishedItem(c))
    .map((c) => ({
      url: `${base}/services/${c.slug}`,
      ...(c.updatedAt ? { lastModified: new Date(c.updatedAt) } : {}),
      changeFrequency: 'weekly',
      priority: 0.8,
    }));

  const servicePages: MetadataRoute.Sitemap = services
    .filter((s) => isPublishedItem(s) && s.category && isPublishedItem(s.category))
    .map((s) => ({
      url: `${base}/services/${s.category?.slug || 'services'}/${s.slug}`,
      lastModified: s.updatedAt ? new Date(s.updatedAt) : fallbackDate,
      changeFrequency: 'weekly',
      priority: 0.7,
    }));

  const blogPages: MetadataRoute.Sitemap = blogs
    .filter((b) => isPublishedItem(b))
    .map((b) => ({
      url: `${base}/blog/${b.slug}`,
      lastModified: b.updatedAt ? new Date(b.updatedAt) : b.createdAt ? new Date(b.createdAt) : fallbackDate,
      changeFrequency: 'monthly',
      priority: 0.6,
    }));

  const brandPages: MetadataRoute.Sitemap = brands
    .filter((b) => b.publicStatus === CONTENT_STATUS.PUBLISHED)
    .map((b) => ({
      url: `${base}/brands/${b.slug}`,
      ...(b.updatedAt ? { lastModified: new Date(b.updatedAt) } : {}),
      changeFrequency: 'monthly',
      priority: 0.6,
    }));

  const locationPages: MetadataRoute.Sitemap = (settings.serviceAreas || [])
    .filter((a): a is { slug: string; status?: string } => Boolean(a.slug) && a.status === CONTENT_STATUS.PUBLISHED)
    .map((a) => ({
      url: `${base}/locations/${a.slug}`,
      ...(settingsUpdated ? { lastModified: settingsUpdated } : {}),
      changeFrequency: 'monthly',
      priority: 0.8,
    }));

  const quoteCategoryPages: MetadataRoute.Sitemap = (quoteCategories.items || [])
    .filter((c) => Boolean(c.slug))
    .map((c) => ({
      url: `${base}/quote/category/${c.slug}`,
      ...(c.updatedAt ? { lastModified: new Date(c.updatedAt) } : {}),
      changeFrequency: 'weekly',
      priority: 0.8,
    }));

  const quoteProductPages: MetadataRoute.Sitemap = (quoteProducts.items || [])
    .filter((p) => Boolean(p.slug))
    .map((p) => ({
      url: `${base}/quote/${p.slug}`,
      ...(p.updatedAt ? { lastModified: new Date(p.updatedAt) } : {}),
      changeFrequency: 'weekly',
      priority: 0.75,
    }));

  return [...staticPages, ...locationPages, ...categoryPages, ...servicePages, ...brandPages, ...blogPages, ...quoteCategoryPages, ...quoteProductPages];
}
