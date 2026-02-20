import { MetadataRoute } from 'next';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const base = 'https://servicedunia.com';

    const staticPages: MetadataRoute.Sitemap = [
        { url: base, lastModified: new Date(), changeFrequency: 'weekly', priority: 1 },
        { url: `${base}/services`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.9 },
        { url: `${base}/book`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.8 },
        { url: `${base}/contact`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.7 },
        { url: `${base}/blog`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.8 },
    ];

    try {
        const [catRes, svcRes, blogRes] = await Promise.all([
            fetch(`${API_BASE}/categories`).then(r => r.json()),
            fetch(`${API_BASE}/services`).then(r => r.json()),
            fetch(`${API_BASE}/blog`).then(r => r.json()),
        ]);

        const categoryPages = (catRes.data || []).map((c: { slug: string }) => ({
            url: `${base}/services/${c.slug}`,
            lastModified: new Date(),
            changeFrequency: 'weekly' as const,
            priority: 0.8,
        }));

        const servicePages = (svcRes.data || []).map((s: { slug: string; category: { slug: string } }) => ({
            url: `${base}/services/${s.category?.slug || 'services'}/${s.slug}`,
            lastModified: new Date(),
            changeFrequency: 'weekly' as const,
            priority: 0.7,
        }));

        const blogPages = (blogRes.data || []).map((b: { slug: string; createdAt: string }) => ({
            url: `${base}/blog/${b.slug}`,
            lastModified: new Date(b.createdAt),
            changeFrequency: 'monthly' as const,
            priority: 0.6,
        }));

        return [...staticPages, ...categoryPages, ...servicePages, ...blogPages];
    } catch {
        return staticPages;
    }
}
