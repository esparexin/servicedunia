import {
  API_ENDPOINTS,
  type CustomerEnquiryCreate,
  type CustomerEnquiryResponse,
  type GuestProfileDto,
  type GuestProfileUpdate,
  type GuestQuotationDetail,
  type GuestQuotationListResponse,
  type PublicCatalogueFacetsResponse,
  type PublicQuoteProductDto,
  type PublicQuoteProductListResponse,
  type PublicQuoteRecommendationItem,
  type QuoteCategoryResponse,
} from '@servicedunia/contracts';
import { API_BASE, requestJson } from './http-client';

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
}

function buildQuery(params: Record<string, string | number | undefined>) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') qs.set(k, String(v));
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export async function fetchQuoteCategories(signal?: AbortSignal): Promise<QuoteCategoryResponse[]> {
  const res = await requestJson<ApiEnvelope<{ items: QuoteCategoryResponse[]; total: number }>>(
    API_ENDPOINTS.PUBLIC.QUOTE_CATEGORIES,
    { audience: 'public', signal },
  );
  return res.data?.items || [];
}

export async function fetchQuoteBrands(
  signal?: AbortSignal,
): Promise<Array<{ id: string; name: string; slug: string }>> {
  const res = await requestJson<ApiEnvelope<{ items: Array<{ id: string; name: string; slug: string }> }>>(
    API_ENDPOINTS.PUBLIC.QUOTE_BRANDS,
    { audience: 'public', signal },
  );
  return res.data?.items || [];
}

export async function fetchQuoteProducts(
  params: {
    limit?: number;
    offset?: number;
    q?: string;
    categorySlug?: string;
    brandSlug?: string;
    specs?: string;
    sort?: string;
  },
  signal?: AbortSignal,
): Promise<PublicQuoteProductListResponse> {
  const qs = buildQuery(params);
  const res = await requestJson<ApiEnvelope<PublicQuoteProductListResponse>>(
    `${API_ENDPOINTS.PUBLIC.QUOTE_PRODUCTS}${qs}`,
    { audience: 'public', signal },
  );
  return res.data;
}

export async function fetchQuoteProductBySlug(
  slug: string,
  signal?: AbortSignal,
): Promise<PublicQuoteProductDto> {
  const res = await requestJson<ApiEnvelope<PublicQuoteProductDto>>(
    API_ENDPOINTS.PUBLIC.QUOTE_PRODUCT_BY_SLUG(slug),
    { audience: 'public', signal },
  );
  return res.data;
}

export async function fetchQuoteProductRecommendations(
  productIdOrSlug: string,
  signal?: AbortSignal,
): Promise<PublicQuoteRecommendationItem[]> {
  const res = await requestJson<ApiEnvelope<PublicQuoteRecommendationItem[]>>(
    API_ENDPOINTS.PUBLIC.QUOTE_PRODUCT_RECOMMENDATIONS(productIdOrSlug),
    { audience: 'public', signal },
  );
  return res.data || [];
}

export async function fetchQuoteFacets(
  params: { q?: string; categorySlug?: string; brandSlug?: string; specs?: string },
  signal?: AbortSignal,
): Promise<PublicCatalogueFacetsResponse> {
  const qs = buildQuery(params);
  const res = await requestJson<ApiEnvelope<PublicCatalogueFacetsResponse>>(
    `${API_ENDPOINTS.PUBLIC.QUOTE_FACETS}${qs}`,
    { audience: 'public', signal },
  );
  return res.data;
}

export async function submitQuoteEnquiry(input: CustomerEnquiryCreate): Promise<CustomerEnquiryResponse> {
  const res = await requestJson<ApiEnvelope<CustomerEnquiryResponse>>(API_ENDPOINTS.PUBLIC.QUOTE_ENQUIRIES, {
    method: 'POST',
    credentials: 'include',
    audience: 'public',
    body: JSON.stringify(input),
  });
  return res.data;
}

export async function fetchGuestQuotations(signal?: AbortSignal): Promise<GuestQuotationListResponse> {
  const res = await requestJson<ApiEnvelope<GuestQuotationListResponse>>(
    API_ENDPOINTS.PUBLIC.QUOTE_GUEST_QUOTATIONS,
    { credentials: 'include', audience: 'public', signal },
  );
  return res.data;
}

export async function updateGuestProfile(input: GuestProfileUpdate): Promise<GuestProfileDto> {
  const res = await requestJson<ApiEnvelope<GuestProfileDto>>(API_ENDPOINTS.PUBLIC.QUOTE_GUEST_PROFILE, {
    method: 'PATCH',
    credentials: 'include',
    audience: 'public',
    body: JSON.stringify(input),
  });
  return res.data;
}

export async function updateGuestQuotationEmail(
  id: string,
  customerEmail: string | null,
): Promise<GuestQuotationDetail> {
  const res = await requestJson<ApiEnvelope<GuestQuotationDetail>>(
    API_ENDPOINTS.PUBLIC.QUOTE_GUEST_QUOTATION_EMAIL(id),
    {
      method: 'PATCH',
      credentials: 'include',
      audience: 'public',
      body: JSON.stringify({ customerEmail }),
    },
  );
  return res.data;
}

export function getGuestQuotationPdfUrl(id: string): string {
  return `${API_BASE}${API_ENDPOINTS.PUBLIC.QUOTE_GUEST_QUOTATION_PDF(id)}`;
}

export function buildQuoteCatalogueUrl(state: {
  viewAll?: boolean;
  q?: string;
  categorySlug?: string;
  brandSlug?: string;
  specs?: string;
  sort?: string;
  page?: number;
}): string {
  const qs = new URLSearchParams();
  if (state.viewAll) qs.set('view', 'all');
  if (state.categorySlug) qs.set('category', state.categorySlug);
  if (state.brandSlug) qs.set('brand', state.brandSlug);
  if (state.q?.trim()) qs.set('q', state.q.trim());
  if (state.specs) qs.set('specs', state.specs);
  if (state.sort) qs.set('sort', state.sort);
  if (state.page && state.page > 1) qs.set('page', String(state.page));
  const query = qs.toString();
  return query ? `/quote?${query}` : '/quote';
}

/** Orders categories parent-first with nesting depth for hierarchical filter menus. */
export function flattenQuoteCategories(categories: QuoteCategoryResponse[]): Array<{ cat: QuoteCategoryResponse; depth: number }> {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const children = new Map<string, QuoteCategoryResponse[]>();
  const roots: QuoteCategoryResponse[] = [];
  for (const c of categories) {
    if (!c.parentId || !byId.has(c.parentId)) roots.push(c);
    else children.set(c.parentId, [...(children.get(c.parentId) ?? []), c]);
  }
  const flat: Array<{ cat: QuoteCategoryResponse; depth: number }> = [];
  const visit = (node: QuoteCategoryResponse, depth: number) => {
    flat.push({ cat: node, depth });
    for (const child of children.get(node.id) ?? []) visit(child, depth + 1);
  };
  roots.forEach((r) => visit(r, 0));
  return flat;
}
