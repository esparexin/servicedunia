import {
  API_ENDPOINTS,
  type AdminQuoteCategoryCreate,
  type AdminQuoteCategoryUpdate,
  type AdminQuoteProductCreate,
  type AdminQuoteProductDetailResponse,
  type AdminQuoteProductListItem,
  type AdminQuoteProductListResponse,
  type AdminQuoteProductUpdate,
  type AdminQuoteRelationshipCreate,
  type AdminQuoteRelationshipUpdate,
  type AdminQuoteVariantCreate,
  type AdminQuotationDetail,
  type AdminQuotationItemsResolve,
  type AdminQuotationListResponse,
  type ContentStatus,
  type DeviceBrandDto,
  type QuotationMetricsResponse,
  type QuoteStatus,
  type QuoteCategoryListResponse,
  type QuoteCategoryResponse,
  type QuoteImportBatchResponse,
  type QuoteImportMode,
  type QuoteImportPreviewResponse,
} from '@servicedunia/contracts';
import { buildListQueryString } from './api';
import { API_BASE, requestJson } from './http-client';

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
}

export const adminCall = <T>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  token: string,
  body?: unknown,
  signal?: AbortSignal,
) =>
  requestJson<ApiEnvelope<T>>(path, {
    method,
    headers: { Authorization: `Bearer ${token}` },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    ...(signal ? { signal } : {}),
  }).then((res) => res.data);

export const fetchAdminQuotations = (
  token: string,
  params?: { limit?: number; offset?: number; q?: string; status?: string },
  signal?: AbortSignal,
) => adminCall<AdminQuotationListResponse>('GET', `${API_ENDPOINTS.ADMIN.QUOTATIONS}${buildListQueryString(params)}`, token, undefined, signal);

export const fetchQuotationMetrics = (token: string, signal?: AbortSignal) =>
  adminCall<QuotationMetricsResponse>('GET', API_ENDPOINTS.ADMIN.QUOTATIONS_METRICS, token, undefined, signal);

export const fetchAdminQuotationById = (token: string, id: string, signal?: AbortSignal) =>
  adminCall<AdminQuotationDetail>('GET', API_ENDPOINTS.ADMIN.QUOTATION_BY_ID(id), token, undefined, signal);

export const updateAdminQuotationStatus = (token: string, id: string, status: QuoteStatus) =>
  adminCall<AdminQuotationDetail>('PATCH', API_ENDPOINTS.ADMIN.QUOTATION_STATUS(id), token, { status });

export const fetchAdminQuoteBrands = (token: string, signal?: AbortSignal) =>
  adminCall<{ items?: DeviceBrandDto[]; pagination?: { pages?: number } } | DeviceBrandDto[]>(
    'GET',
    `${API_ENDPOINTS.ADMIN.BRANDS}${buildListQueryString({ limit: 100 })}`,
    token,
    undefined,
    signal,
  ).then((res) => (Array.isArray(res) ? res : res?.items || []));

export async function fetchAllAdminQuoteBrands(token: string, signal?: AbortSignal): Promise<DeviceBrandDto[]> {
  const first = await adminCall<{ items?: DeviceBrandDto[]; pagination?: { pages?: number } } | DeviceBrandDto[]>(
    'GET',
    `${API_ENDPOINTS.ADMIN.BRANDS}${buildListQueryString({ page: 1, limit: 100 })}`,
    token,
    undefined,
    signal,
  );
  if (Array.isArray(first)) return first;
  const items = [...(first?.items || [])];
  const pages = first?.pagination?.pages || 1;
  for (let page = 2; page <= pages; page += 1) {
    const next = await adminCall<{ items?: DeviceBrandDto[] }>(
      'GET',
      `${API_ENDPOINTS.ADMIN.BRANDS}${buildListQueryString({ page, limit: 100 })}`,
      token,
      undefined,
      signal,
    );
    items.push(...(next?.items || []));
  }
  return items;
}

async function fetchAllOffsetPages<T>(
  fetchPage: (offset: number) => Promise<{ items: T[]; total: number }>,
): Promise<T[]> {
  const all: T[] = [];
  let offset = 0;
  while (true) {
    const res = await fetchPage(offset);
    const batch = res?.items || [];
    all.push(...batch);
    if (batch.length === 0 || all.length >= (res?.total || 0)) break;
    offset += batch.length;
  }
  return all;
}

export const resolveAdminQuotationItems = (token: string, id: string, payload: AdminQuotationItemsResolve) =>
  adminCall<AdminQuotationDetail>('PATCH', API_ENDPOINTS.ADMIN.QUOTATION_ITEMS(id), token, payload);

export async function downloadAdminAuthorizedBlob(token: string, endpoint: string, filename: string): Promise<void> {
  const res = await fetch(`${API_BASE}${endpoint}`, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(`Download failed (${res.status})`);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const fetchAdminQuoteCategories = (
  token: string,
  params?: { limit?: number; offset?: number; q?: string; status?: string },
  signal?: AbortSignal,
) => adminCall<QuoteCategoryListResponse>('GET', `${API_ENDPOINTS.ADMIN.QUOTE_CATEGORIES}${buildListQueryString(params)}`, token, undefined, signal);

export const fetchAllAdminQuoteCategories = (
  token: string,
  params?: { q?: string; status?: string },
  signal?: AbortSignal,
): Promise<QuoteCategoryResponse[]> =>
  fetchAllOffsetPages((offset) => fetchAdminQuoteCategories(token, { ...params, limit: 100, offset }, signal));

export const createAdminQuoteCategory = (token: string, input: AdminQuoteCategoryCreate) =>
  adminCall<QuoteCategoryResponse>('POST', API_ENDPOINTS.ADMIN.QUOTE_CATEGORIES, token, input);

export const updateAdminQuoteCategory = (token: string, id: string, input: AdminQuoteCategoryUpdate) =>
  adminCall<QuoteCategoryResponse>('PUT', API_ENDPOINTS.ADMIN.QUOTE_CATEGORY_BY_ID(id), token, input);

export const updateAdminQuoteCategoryStatus = (token: string, id: string, status: ContentStatus) =>
  adminCall<QuoteCategoryResponse>('PATCH', API_ENDPOINTS.ADMIN.QUOTE_CATEGORY_STATUS(id), token, { status });

export const deleteAdminQuoteCategory = (token: string, id: string) =>
  adminCall<{ id: string }>('DELETE', API_ENDPOINTS.ADMIN.QUOTE_CATEGORY_BY_ID(id), token);

export const fetchAdminQuoteProducts = (
  token: string,
  params?: { limit?: number; offset?: number; q?: string; status?: string; brandId?: string; categoryId?: string },
  signal?: AbortSignal,
) => adminCall<AdminQuoteProductListResponse>('GET', `${API_ENDPOINTS.ADMIN.QUOTE_PRODUCTS}${buildListQueryString(params)}`, token, undefined, signal);

export const fetchAllAdminQuoteProducts = (
  token: string,
  params?: { q?: string; status?: string; brandId?: string; categoryId?: string },
  signal?: AbortSignal,
): Promise<AdminQuoteProductListItem[]> =>
  fetchAllOffsetPages((offset) => fetchAdminQuoteProducts(token, { ...params, limit: 100, offset }, signal));

export const fetchAdminQuoteProductById = (token: string, id: string, signal?: AbortSignal) =>
  adminCall<AdminQuoteProductDetailResponse>('GET', API_ENDPOINTS.ADMIN.QUOTE_PRODUCT_BY_ID(id), token, undefined, signal);

export const createAdminQuoteProduct = (token: string, input: AdminQuoteProductCreate) =>
  adminCall<AdminQuoteProductDetailResponse>('POST', API_ENDPOINTS.ADMIN.QUOTE_PRODUCTS, token, input);

export const updateAdminQuoteProduct = (token: string, id: string, input: AdminQuoteProductUpdate) =>
  adminCall<AdminQuoteProductDetailResponse>('PUT', API_ENDPOINTS.ADMIN.QUOTE_PRODUCT_BY_ID(id), token, input);

export const updateAdminQuoteProductStatus = (token: string, id: string, status: ContentStatus) =>
  adminCall<AdminQuoteProductDetailResponse>('PATCH', API_ENDPOINTS.ADMIN.QUOTE_PRODUCT_STATUS(id), token, { status });

export const deleteAdminQuoteProduct = (token: string, id: string) =>
  adminCall<{ id: string }>('DELETE', API_ENDPOINTS.ADMIN.QUOTE_PRODUCT_BY_ID(id), token);

export const createAdminQuoteVariant = (token: string, productId: string, input: AdminQuoteVariantCreate) =>
  adminCall<AdminQuoteProductDetailResponse>('POST', API_ENDPOINTS.ADMIN.QUOTE_PRODUCT_VARIANTS(productId), token, input);

export const deleteAdminQuoteVariant = (token: string, productId: string, id: string) =>
  adminCall<AdminQuoteProductDetailResponse>('DELETE', API_ENDPOINTS.ADMIN.QUOTE_PRODUCT_VARIANT_BY_ID(productId, id), token);

export const createAdminQuoteRelationship = (token: string, productId: string, input: AdminQuoteRelationshipCreate) =>
  adminCall<AdminQuoteProductDetailResponse>('POST', API_ENDPOINTS.ADMIN.QUOTE_PRODUCT_RELATIONSHIPS(productId), token, input);

export const updateAdminQuoteRelationship = (
  token: string,
  productId: string,
  id: string,
  input: AdminQuoteRelationshipUpdate,
) => adminCall<AdminQuoteProductDetailResponse>('PATCH', API_ENDPOINTS.ADMIN.QUOTE_PRODUCT_RELATIONSHIP_BY_ID(productId, id), token, input);

export const deleteAdminQuoteRelationship = (token: string, productId: string, id: string) =>
  adminCall<AdminQuoteProductDetailResponse>('DELETE', API_ENDPOINTS.ADMIN.QUOTE_PRODUCT_RELATIONSHIP_BY_ID(productId, id), token);

export async function previewQuoteImportCsv(
  token: string,
  fileOrCsv: File | string,
  mode: QuoteImportMode,
): Promise<QuoteImportPreviewResponse> {
  if (typeof fileOrCsv === 'string') {
    return adminCall<QuoteImportPreviewResponse>('POST', API_ENDPOINTS.ADMIN.QUOTE_IMPORTS_PREVIEW, token, {
      csvContent: fileOrCsv,
      mode,
    });
  }
  const fd = new FormData();
  fd.append('file', fileOrCsv);
  fd.append('mode', mode);
  const res = await requestJson<ApiEnvelope<QuoteImportPreviewResponse>>(API_ENDPOINTS.ADMIN.QUOTE_IMPORTS_PREVIEW, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: fd,
  });
  return res.data;
}

export const confirmQuoteImportBatch = (token: string, batchId: string) =>
  adminCall<{ batchId: string; appliedRows: number; skippedRows: number }>(
    'POST',
    API_ENDPOINTS.ADMIN.QUOTE_IMPORTS_CONFIRM(batchId),
    token,
  );

export const fetchQuoteImportBatches = (token: string, signal?: AbortSignal) =>
  adminCall<{ items: QuoteImportBatchResponse[]; total: number }>('GET', API_ENDPOINTS.ADMIN.QUOTE_IMPORTS_BATCHES, token, undefined, signal);

export {
  buildQuoteProductPayload,
  toInitialQuoteProductValues,
  type QuoteProductEditorValues,
} from './quote-product-form';
