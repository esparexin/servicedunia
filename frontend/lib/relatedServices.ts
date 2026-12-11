import type { BlogDto, ServiceDto } from '@servicedunia/contracts';

/** Rank published repair guides matching a service's category, device types, brands, and symptoms. */
export function matchRelatedGuides(
  blogs: BlogDto[],
  service: ServiceDto,
  categorySlug: string,
  limit = 3,
): BlogDto[] {
  const tokens = new Set<string>();
  const addToken = (val?: string) => {
    const clean = (val || '').trim().toLowerCase().replace(/[_\s]+/g, '-');
    if (clean) tokens.add(clean);
  };
  addToken(categorySlug);
  for (const dt of service.deviceTypes || []) {
    addToken(`${dt.toLowerCase()}-repair`);
    addToken(dt);
  }
  for (const sym of service.symptomKeys || []) addToken(sym);
  for (const b of service.supportedBrands || []) {
    if (typeof b === 'object') addToken(b.slug || b.name);
  }

  return blogs
    .filter((b) => !b.status || b.status === 'PUBLISHED')
    .map((blog) => {
      const score = (blog.tags || []).reduce((acc, tag) => {
        const norm = tag.trim().toLowerCase().replace(/[_\s]+/g, '-');
        return acc + (tokens.has(norm) ? 1 : 0);
      }, 0);
      return { blog, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.blog);
}

/** Rank published repair services matching a blog or guide's tags. */
export function matchRelatedServices(services: ServiceDto[], blog: BlogDto, limit = 4): ServiceDto[] {
  const tagSet = new Set(
    (blog.tags || []).map((t) => t.trim().toLowerCase().replace(/[_\s]+/g, '-')).filter(Boolean),
  );
  if (tagSet.size === 0) return [];

  return services
    .filter((s) => !s.status || s.status === 'PUBLISHED')
    .map((svc) => {
      const cat = typeof svc.category === 'object' ? svc.category : null;
      const tokens = new Set<string>();
      if (cat?.slug) tokens.add(cat.slug.toLowerCase());
      for (const dt of svc.deviceTypes || []) {
        tokens.add(dt.toLowerCase());
        tokens.add(`${dt.toLowerCase()}-repair`);
      }
      for (const sym of svc.symptomKeys || []) tokens.add(sym.toLowerCase().replace(/[_\s]+/g, '-'));
      for (const b of svc.supportedBrands || []) {
        if (typeof b === 'object' && b.slug) tokens.add(b.slug.toLowerCase());
      }
      let score = 0;
      for (const tag of tagSet) {
        if (tokens.has(tag) || svc.slug.includes(tag)) score += 1;
      }
      if (svc.isPopular) score += 0.1;
      return { svc, score };
    })
    .filter((entry) => entry.score >= 1)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.svc);
}
