import type { MetadataRoute } from 'next';
import { API_ENDPOINTS, BUSINESS_SETTINGS, CONTENT_STATUS } from '@servicedunia/contracts';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

function isPublishedItem(item: { status?: string; isActive?: boolean; isPublished?: boolean; isArchived?: boolean }) {
  if (item.status) return item.status === CONTENT_STATUS.PUBLISHED;
  return Boolean((item.isActive ?? item.isPublished) && !item.isArchived);
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = BUSINESS_SETTINGS.domain;
  const now = new Date();

  const staticPages: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: 'weekly', priority: 1 },
    { url: `${base}/services`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${base}/about`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${base}/contact`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${base}/blog`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
  ];

  try {
    const [catRes, svcRes, blogRes, brandRes, settingsRes] = await Promise.all([
      fetch(`${API_BASE}${API_ENDPOINTS.PUBLIC.CATEGORIES}`, { next: { revalidate: 300 } }).then((r) => r.json()),
      fetch(`${API_BASE}${API_ENDPOINTS.PUBLIC.SERVICES}`, { next: { revalidate: 300 } }).then((r) => r.json()),
      fetch(`${API_BASE}${API_ENDPOINTS.PUBLIC.BLOGS}`, { next: { revalidate: 300 } }).then((r) => r.json()),
      fetch(`${API_BASE}${API_ENDPOINTS.PUBLIC.BRANDS}`, { next: { revalidate: 300 } }).then((r) => r.json()),
      fetch(`${API_BASE}${API_ENDPOINTS.PUBLIC.SETTINGS_LOGO}`, { next: { revalidate: 300 } }).then((r) => r.json()),
    ]);

    const categoryPages: MetadataRoute.Sitemap = (catRes.data || [])
      .filter((c: { status?: string; isActive?: boolean; isArchived?: boolean }) => isPublishedItem(c))
      .map((c: { slug: string }) => ({
        url: `${base}/services/${c.slug}`,
        lastModified: now,
        changeFrequency: 'weekly',
        priority: 0.8,
      }));

    const servicePages: MetadataRoute.Sitemap = (svcRes.data || [])
      .filter(
        (s: { status?: string; isActive?: boolean; isArchived?: boolean; category?: { status?: string; isActive?: boolean; isArchived?: boolean } }) =>
          isPublishedItem(s) && s.category && isPublishedItem(s.category),
      )
      .map((s: { slug: string; updatedAt?: string; category?: { slug?: string } }) => ({
        url: `${base}/services/${s.category?.slug || 'services'}/${s.slug}`,
        lastModified: s.updatedAt ? new Date(s.updatedAt) : now,
        changeFrequency: 'weekly',
        priority: 0.7,
      }));

    const blogPages: MetadataRoute.Sitemap = (blogRes.data || [])
      .filter((b: { isPublished?: boolean; isArchived?: boolean; status?: string }) => isPublishedItem(b))
      .map((b: { slug: string; updatedAt?: string; createdAt?: string }) => ({
        url: `${base}/blog/${b.slug}`,
        lastModified: b.updatedAt ? new Date(b.updatedAt) : b.createdAt ? new Date(b.createdAt) : now,
        changeFrequency: 'monthly',
        priority: 0.6,
      }));

    const brandPages: MetadataRoute.Sitemap = (brandRes.data || [])
      .filter((b: { publicStatus?: string }) => b.publicStatus === CONTENT_STATUS.PUBLISHED)
      .map((b: { slug: string; updatedAt?: string }) => ({
        url: `${base}/brands/${b.slug}`,
        lastModified: b.updatedAt ? new Date(b.updatedAt) : now,
        changeFrequency: 'monthly',
        priority: 0.6,
      }));

    const locationPages: MetadataRoute.Sitemap = (settingsRes.data?.serviceAreas || [])
      .filter((a: { slug?: string; status?: string }) => a.slug && a.status === CONTENT_STATUS.PUBLISHED)
      .map((a: { slug: string }) => ({
        url: `${base}/locations/${a.slug}`,
        lastModified: now,
        changeFrequency: 'monthly',
        priority: 0.8,
      }));

    return [...staticPages, ...locationPages, ...categoryPages, ...servicePages, ...brandPages, ...blogPages];
  } catch {
    return staticPages;
  }
}
