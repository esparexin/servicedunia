import { cache } from 'react';
import {
  API_ENDPOINTS,
  parseQuoteCatalogueRouteState,
  type StoreDraft, type StoreSection, storeSectionSchema,
  type PublicAttributeFacet,
  type PublicQuoteCategoryDetail,
  type PublicQuoteProductDto,
  type PublicQuoteProductListResponse,
  type PublicQuoteRecommendationItem,
  type QuoteCategoryResponse,
  type QuoteProductSort,
} from '@servicedunia/contracts';
import { API_BASE } from './http-client';
import { fetchPublicResource, isNotFoundError } from './public-cache';
import {
  QUOTE_CATALOGUE_PAGE_SIZE,
  buildQuoteCatalogueRequestKey,
  buildQuoteQuery,
  type QuoteCategoryPageData,
  type QuoteProductPageData,
  type QuoteStorefrontInitialData,
} from './quote-catalogue-state';

function fetchQuoteServerJson<T>(endpoint: string, tag: string, cacheKey = endpoint): Promise<T> {
  return fetchPublicResource<{ data: T }>(`${API_BASE}${endpoint}`, {
    cacheKey: `quote-ssr:${cacheKey}`,
    tags: [tag],
  }).then((res) => res.payload.data);
}

export async function fetchQuoteStorefrontInitialData(
  rawSearchParams?: Record<string, string | string[] | undefined>,
): Promise<QuoteStorefrontInitialData> {
  const route = parseQuoteCatalogueRouteState(rawSearchParams);
  const effectiveSort: QuoteProductSort = route.sort || (route.isListing ? 'name_asc' : 'newest');
  const requestKey = buildQuoteCatalogueRequestKey({
    q: route.q,
    category: route.category,
    brand: route.brand,
    sort: effectiveSort,
    specs: route.specs,
    page: route.page,
  });

  const queryBase = {
    q: route.q || undefined,
    categorySlug: route.category || undefined,
    brandSlug: route.brand || undefined,
    specs: route.specs || undefined,
  };
  const productsQs = buildQuoteQuery({
    ...queryBase,
    sort: effectiveSort,
    limit: QUOTE_CATALOGUE_PAGE_SIZE,
    offset: (route.page - 1) * QUOTE_CATALOGUE_PAGE_SIZE,
  });
  const facetsQs = buildQuoteQuery(queryBase);

  const [catsSettled, brandsSettled, prodsSettled, facetsSettled] = await Promise.allSettled([
    fetchQuoteServerJson<{ items: QuoteCategoryResponse[] }>(API_ENDPOINTS.PUBLIC.QUOTE_CATEGORIES, 'quote-categories'),
    fetchQuoteServerJson<{ items: Array<{ id: string; name: string; slug: string }> }>(API_ENDPOINTS.PUBLIC.QUOTE_BRANDS, 'quote-brands'),
    fetchQuoteServerJson<PublicQuoteProductListResponse>(`${API_ENDPOINTS.PUBLIC.QUOTE_PRODUCTS}${productsQs}`, 'quote-products'),
    route.isListing
      ? fetchQuoteServerJson<{ attributes: PublicAttributeFacet[] }>(`${API_ENDPOINTS.PUBLIC.QUOTE_FACETS}${facetsQs}`, 'quote-products')
      : Promise.resolve({ attributes: [] as PublicAttributeFacet[] }),
  ]);

  const categories = catsSettled.status === 'fulfilled' ? catsSettled.value?.items || [] : [];
  const brands = brandsSettled.status === 'fulfilled' ? brandsSettled.value?.items || [] : [];
  const products = prodsSettled.status === 'fulfilled' ? prodsSettled.value?.items || [] : [];
  const total = prodsSettled.status === 'fulfilled' ? prodsSettled.value?.total ?? 0 : 0;
  const facets = facetsSettled.status === 'fulfilled' ? facetsSettled.value?.attributes || [] : [];

  const metaError =
    catsSettled.status === 'rejected' || brandsSettled.status === 'rejected'
      ? 'Unable to load catalogue filters.'
      : null;
  const error = prodsSettled.status === 'rejected' ? 'Unable to load product catalogue.' : null;

  return { requestKey, categories, brands, products, facets, total, error, metaError };
}

export const getQuoteProductPageData = cache(async (slug: string): Promise<QuoteProductPageData> => {
  let product: PublicQuoteProductDto | null = null;
  try {
    product = await fetchQuoteServerJson<PublicQuoteProductDto | null>(
      API_ENDPOINTS.PUBLIC.QUOTE_PRODUCT_BY_SLUG(slug),
      'quote-products',
      `quote-meta:${slug}`,
    );
    if (!product) return { product: null, missing: true, recommendations: [], categoryPeers: [] };
  } catch (err: unknown) {
    return { product: null, missing: isNotFoundError(err), recommendations: [], categoryPeers: [] };
  }

  const primaryCatSlug = product.categories[0]?.slug;
  const [recsSettled, peersSettled] = await Promise.allSettled([
    fetchQuoteServerJson<PublicQuoteRecommendationItem[]>(
      API_ENDPOINTS.PUBLIC.QUOTE_PRODUCT_RECOMMENDATIONS(slug),
      'quote-products',
    ),
    primaryCatSlug
      ? fetchQuoteServerJson<PublicQuoteProductListResponse>(
          `${API_ENDPOINTS.PUBLIC.QUOTE_PRODUCTS}${buildQuoteQuery({ categorySlug: primaryCatSlug, limit: 8 })}`,
          'quote-products',
        )
      : Promise.resolve({ items: [] as PublicQuoteProductDto[], total: 0 }),
  ]);

  return {
    product,
    missing: false,
    recommendations: recsSettled.status === 'fulfilled' ? recsSettled.value || [] : [],
    categoryPeers: peersSettled.status === 'fulfilled' ? peersSettled.value?.items || [] : [],
  };
});

export const getQuoteCategoryPageData = cache(async (slug: string): Promise<QuoteCategoryPageData> => {
  try {
    const detail = await fetchQuoteServerJson<PublicQuoteCategoryDetail | null>(
      API_ENDPOINTS.PUBLIC.QUOTE_CATEGORY_BY_SLUG(slug),
      'quote-categories',
      `quote-category:${slug}`,
    );
    if (!detail?.category) {
      return { category: null, ancestors: [], children: [], products: [], total: 0, missing: true };
    }
    const qs = buildQuoteQuery({ categorySlug: slug, sort: 'name_asc', limit: QUOTE_CATALOGUE_PAGE_SIZE, offset: 0 });
    const prodsRes = await fetchQuoteServerJson<PublicQuoteProductListResponse>(
      `${API_ENDPOINTS.PUBLIC.QUOTE_PRODUCTS}${qs}`,
      'quote-products',
      `quote-category-products:${slug}`,
    ).catch(() => ({ items: [] as PublicQuoteProductDto[], total: 0 }));

    return {
      category: detail.category,
      ancestors: detail.ancestors || [],
      children: detail.children || [],
      products: prodsRes.items || [],
      total: prodsRes.total ?? 0,
      missing: false,
    };
  } catch (err: unknown) {
    return {
      category: null,
      ancestors: [],
      children: [],
      products: [],
      total: 0,
      missing: isNotFoundError(err),
      error: isNotFoundError(err) ? null : 'Unable to load category catalogue.',
    };
  }
});

// Withdrawal and expiry must never fall back to the catalogue's last-known-good cache.
export async function fetchStoreSections(page: StoreDraft['page'], categories: string[] = []) {
  const query = new URLSearchParams({ page, categories: categories.join(',') });
  try {
    const response = await fetch(`${API_BASE}${API_ENDPOINTS.PUBLIC.STOREFRONT}?${query}`, {
      cache: 'no-store', signal: AbortSignal.timeout(2500),
    });
    if (response.ok) {
      const sections: StoreSection[] = storeSectionSchema.array().parse((await response.json()).data);
      return sections;
    }
  } catch {
    // Catalogue navigation and quotation remain available during a presentation outage.
  }
  return [];
}
