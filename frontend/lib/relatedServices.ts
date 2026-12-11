import type { BlogDto, ServiceDto } from '@servicedunia/contracts';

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
