import type { MetadataRoute } from 'next';
import { API_ENDPOINTS, BUSINESS_SETTINGS, CONTENT_STATUS } from '@servicedunia/contracts';
import { fetchPublicResource } from '@/lib/public-cache';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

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

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = BUSINESS_SETTINGS.domain;
  const fallbackDate = new Date();

  const staticPages: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${base}/services`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${base}/about`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${base}/contact`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${base}/blog`, changeFrequency: 'weekly', priority: 0.8 },
  ];

  try {
    const [catRes, svcRes, blogRes, brandRes, settingsRes] = await Promise.all([
      fetchSitemapJson<Array<{ slug: string; status?: string; isActive?: boolean; isArchived?: boolean; updatedAt?: string }>>(
        API_ENDPOINTS.PUBLIC.CATEGORIES,
        'categories',
      ),
      fetchSitemapJson<
        Array<{
          slug: string;
          status?: string;
          isActive?: boolean;
          isArchived?: boolean;
          updatedAt?: string;
          category?: { slug?: string; status?: string; isActive?: boolean; isArchived?: boolean };
        }>
      >(API_ENDPOINTS.PUBLIC.SERVICES, 'services'),
      fetchSitemapJson<Array<{ slug: string; status?: string; isPublished?: boolean; isArchived?: boolean; updatedAt?: string; createdAt?: string }>>(
        API_ENDPOINTS.PUBLIC.BLOGS,
        'blogs',
      ),
      fetchSitemapJson<Array<{ slug: string; publicStatus?: string; updatedAt?: string }>>(
        API_ENDPOINTS.PUBLIC.BRANDS,
        'brands',
      ),
      fetchSitemapJson<{ updatedAt?: string; serviceAreas?: Array<{ slug?: string; status?: string }> }>(
        API_ENDPOINTS.PUBLIC.SETTINGS_LOGO,
        'settings',
      ),
    ]);

    const settingsUpdated = settingsRes.data?.updatedAt ? new Date(settingsRes.data.updatedAt) : undefined;

    const categoryPages: MetadataRoute.Sitemap = (catRes.data || [])
      .filter((c) => isPublishedItem(c))
      .map((c) => ({
        url: `${base}/services/${c.slug}`,
        ...(c.updatedAt ? { lastModified: new Date(c.updatedAt) } : {}),
        changeFrequency: 'weekly',
        priority: 0.8,
      }));

    const servicePages: MetadataRoute.Sitemap = (svcRes.data || [])
      .filter((s) => isPublishedItem(s) && s.category && isPublishedItem(s.category))
      .map((s) => ({
        url: `${base}/services/${s.category?.slug || 'services'}/${s.slug}`,
        lastModified: s.updatedAt ? new Date(s.updatedAt) : fallbackDate,
        changeFrequency: 'weekly',
        priority: 0.7,
      }));

    const blogPages: MetadataRoute.Sitemap = (blogRes.data || [])
      .filter((b) => isPublishedItem(b))
      .map((b) => ({
        url: `${base}/blog/${b.slug}`,
        lastModified: b.updatedAt ? new Date(b.updatedAt) : b.createdAt ? new Date(b.createdAt) : fallbackDate,
        changeFrequency: 'monthly',
        priority: 0.6,
      }));

    const brandPages: MetadataRoute.Sitemap = (brandRes.data || [])
      .filter((b) => b.publicStatus === CONTENT_STATUS.PUBLISHED)
      .map((b) => ({
        url: `${base}/brands/${b.slug}`,
        ...(b.updatedAt ? { lastModified: new Date(b.updatedAt) } : {}),
        changeFrequency: 'monthly',
        priority: 0.6,
      }));

    const locationPages: MetadataRoute.Sitemap = (settingsRes.data?.serviceAreas || [])
      .filter((a): a is { slug: string; status?: string } => Boolean(a.slug) && a.status === CONTENT_STATUS.PUBLISHED)
      .map((a) => ({
        url: `${base}/locations/${a.slug}`,
        ...(settingsUpdated ? { lastModified: settingsUpdated } : {}),
        changeFrequency: 'monthly',
        priority: 0.8,
      }));

    return [...staticPages, ...locationPages, ...categoryPages, ...servicePages, ...brandPages, ...blogPages];
  } catch {
    return staticPages;
  }
}
