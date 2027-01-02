import type { BlogDto, ServiceDto } from '@servicedunia/contracts';

const norm = (val?: string) => (val || '').trim().toLowerCase().replace(/[_\s]+/g, '-');

function buildServiceTokens(service: ServiceDto, categorySlug: string) {
  const symptoms = new Set((service.symptomKeys || []).map(norm).filter(Boolean));
  const brands = new Set<string>();
  for (const b of service.supportedBrands || []) {
    if (typeof b === 'object' && (b.slug || b.name)) brands.add(norm(b.slug || b.name));
  }
  const divisions = new Set<string>();
  if (categorySlug) divisions.add(norm(categorySlug));
  for (const dt of service.deviceTypes || []) {
    divisions.add(norm(`${dt}-repair`));
    divisions.add(norm(dt));
  }
  return { symptoms, brands, divisions };
}

/** Rank published repair guides matching a service's explicit links, symptoms, brands, and division. */
export function matchRelatedGuides(
  blogs: BlogDto[],
  service: ServiceDto,
  categorySlug: string,
  limit = 3,
): BlogDto[] {
  const { symptoms, brands, divisions } = buildServiceTokens(service, categorySlug);

  return blogs
    .filter((b) => !b.status || b.status === 'PUBLISHED')
    .map((blog) => {
      let score = blog.relatedServiceSlugs?.includes(service.slug) ? 10 : 0;
      for (const rawTag of blog.tags || []) {
        const tag = norm(rawTag);
        if (symptoms.has(tag)) score += 3;
        else if (brands.has(tag)) score += 2;
        else if (divisions.has(tag)) score += 1;
      }
      for (const bSlug of blog.relatedBrandSlugs || []) {
        if (brands.has(norm(bSlug))) score += 1;
      }
      return { blog, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.blog);
}

/** Rank published guides for a category/division page. */
export function matchDivisionGuides(blogs: BlogDto[], categorySlug: string, limit = 4): BlogDto[] {
  const target = norm(categorySlug);
  return blogs
    .filter((b) => !b.status || b.status === 'PUBLISHED')
    .map((blog) => {
      const tags = (blog.tags || []).map(norm);
      let score = tags.includes(target) ? 3 : 0;
      if (target === 'data-recovery' && tags.some((t) => ['data-loss', 'storage-not-detected', 'warranty-replacement'].includes(t))) score += 2;
      if (target === 'macbook-repair' && tags.some((t) => ['macbook', 'apple', 'apple-service-centre'].includes(t))) score += 2;
      if (target === 'laptop-repair' && tags.some((t) => ['authorised-vs-independent', 'out-of-warranty', 'motherboard-repair'].includes(t))) score += 1;
      if (target === 'cctv-service' && tags.some((t) => ['cctv', 'cctv-service', 'dvr', 'nvr', 'poe', 'smps', 'surveillance'].includes(t))) score += 2;
      return { blog, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.blog);
}

/** Rank published guides for regional location pages (hub + core repair safety guides). */
export function matchLocationGuides(blogs: BlogDto[], limit = 4): BlogDto[] {
  const published = blogs.filter((b) => !b.status || b.status === 'PUBLISHED');
  return [...published]
    .sort((a, b) => {
      const score = (post: BlogDto) =>
        (post.tags || []).reduce(
          (acc, t) =>
            acc +
            (['palnadu', 'macherla', 'authorised-vs-independent', 'out-of-warranty', 'repair-cost-guide', 'laptop-repair', 'data-recovery'].includes(norm(t))
              ? 1
              : 0),
          0,
        );
      return score(b) - score(a);
    })
    .slice(0, limit);
}

/** Rank published repair services matching a guide's explicit links, symptoms, brands, and tags. */
export function matchRelatedServices(services: ServiceDto[], blog: BlogDto, limit = 4): ServiceDto[] {
  const explicitSlugs = new Set((blog.relatedServiceSlugs || []).map((s) => s.trim().toLowerCase()).filter(Boolean));
  const tagSet = new Set((blog.tags || []).map(norm).filter(Boolean));
  if (explicitSlugs.size === 0 && tagSet.size === 0) return [];

  return services
    .filter((s) => !s.status || s.status === 'PUBLISHED')
    .map((svc) => {
      const cat = typeof svc.category === 'object' ? svc.category : null;
      let score = explicitSlugs.has(svc.slug.toLowerCase()) ? 10 : 0;
      const symptoms = new Set((svc.symptomKeys || []).map(norm));
      const divisionTokens = new Set<string>();
      if (cat?.slug) divisionTokens.add(norm(cat.slug));
      for (const dt of svc.deviceTypes || []) {
        divisionTokens.add(norm(dt));
        divisionTokens.add(norm(`${dt}-repair`));
        if (dt === 'CCTV') divisionTokens.add('cctv-service');
      }
      for (const tag of tagSet) {
        if (symptoms.has(tag)) score += 3;
        else if (divisionTokens.has(tag) || svc.slug.includes(tag)) score += 1;
      }
      if (svc.isPopular) score += 0.1;
      return { svc, score };
    })
    .filter((entry) => entry.score >= 1)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.svc);
}

/** Rank related published guides for an article page using explicit links, shared tags, service/brand links, and type. */
export function matchRelatedGuidesForArticle(blogs: BlogDto[], current: BlogDto, limit = 3): BlogDto[] {
  const currentTags = new Set((current.tags || []).map(norm).filter(Boolean));
  const currentServices = new Set((current.relatedServiceSlugs || []).map(norm).filter(Boolean));
  const currentBrands = new Set((current.relatedBrandSlugs || []).map(norm).filter(Boolean));
  const explicitGuides = new Set((current.relatedBlogSlugs || []).map(norm).filter(Boolean));

  return blogs
    .filter((b) => b._id !== current._id && b.slug !== current.slug && (!b.status || b.status === 'PUBLISHED') && b.navVisible !== false)
    .map((blog) => {
      let score = explicitGuides.has(norm(blog.slug)) ? 12 : 0;
      if (blog.contentType === current.contentType) score += 1;
      for (const rawTag of blog.tags || []) {
        if (currentTags.has(norm(rawTag))) score += 3;
      }
      for (const svcSlug of blog.relatedServiceSlugs || []) {
        if (currentServices.has(norm(svcSlug))) score += 4;
      }
      for (const brandSlug of blog.relatedBrandSlugs || []) {
        if (currentBrands.has(norm(brandSlug))) score += 2;
      }
      return { blog, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.blog);
}

/** Filter visible published guides by contentType and search query across title, summary, content, and hidden tags. */
export function filterPublishedGuides(blogs: BlogDto[], selectedType: string, query: string): BlogDto[] {
  const needle = query.trim().toLowerCase();
  return blogs.filter((b) => {
    if (b.navVisible === false) return false;
    const matchesType = selectedType === 'all' || (b.contentType || 'blog') === selectedType;
    if (!matchesType) return false;
    if (!needle) return true;
    return [b.title, b.excerpt, b.quickAnswer, b.content, ...(b.tags || [])]
      .filter(Boolean)
      .some((field) => String(field).toLowerCase().includes(needle));
  });
}
