import {
  API_ENDPOINTS,
  PRICING_DISCOUNT_TYPES,
  paiseToRupeeInput,
  quoteSlugify,
  rupeesToPaise,
  type AdminQuoteCategoryCreate,
  type AdminQuoteCategoryUpdate,
  type AdminQuoteProductCreate,
  type AdminQuoteProductDetailResponse,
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
  type GalleryImageDto,
  type PricingDiscountType,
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
  adminCall<{ items?: DeviceBrandDto[] } | DeviceBrandDto[]>(
    'GET',
    `${API_ENDPOINTS.ADMIN.BRANDS}${buildListQueryString({ limit: 100 })}`,
    token,
    undefined,
    signal,
  ).then((res) => (Array.isArray(res) ? res : res?.items || []));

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

export interface QuoteProductEditorValues {
  name: string;
  slug: string;
  brandId: string;
  categoryId: string;
  templateId: string;
  model: string;
  mpn: string;
  unit: string;
  description: string;
  mrpRupees: string;
  offerRupees: string;
  discountType: PricingDiscountType;
  discountValue: string;
  specifications: Record<string, unknown>;
  gallery: GalleryImageDto[];
}

export const toInitialQuoteProductValues = (product: AdminQuoteProductDetailResponse | null): QuoteProductEditorValues => ({
  name: product?.name || '', slug: product?.slug || '', brandId: product?.brandId || '', categoryId: product?.categories[0]?.id || '',
  templateId: product?.templateId || '', model: product?.model || '', mpn: product?.mpn || '', unit: product?.unit || 'piece',
  description: product?.description || '', mrpRupees: paiseToRupeeInput(product?.mrpPaise || 0, true), offerRupees: paiseToRupeeInput(product?.offerPricePaise || 0, true),
  discountType: product?.discountType || PRICING_DISCOUNT_TYPES.NONE, discountValue: String(product?.discountValue || 0),
  specifications: product?.specifications || {},
  gallery: (product?.images || []).map((img, idx) => ({ secure_url: img.url, public_id: '', alt: img.altText || '', order: idx })),
});

export const buildQuoteProductPayload = (values: QuoteProductEditorValues) => ({
  name: values.name.trim(), slug: values.slug.trim() || quoteSlugify(values.name),
  brandId: values.brandId || null, categoryIds: values.categoryId ? [values.categoryId] : [], templateId: values.templateId || null,
  model: values.model.trim() || null, mpn: values.mpn.trim() || null, unit: values.unit.trim() || 'piece', description: values.description.trim() || null,
  mrpPaise: values.mrpRupees ? rupeesToPaise(values.mrpRupees) : 0, offerPricePaise: values.offerRupees ? rupeesToPaise(values.offerRupees) : 0,
  discountType: values.discountType,
  discountValue: values.discountType === 'fixed' ? rupeesToPaise(values.discountValue || '0') : Math.round(Number(values.discountValue || '0')),
  specifications: values.specifications,
  images: values.gallery.map((g, idx) => ({ url: g.secure_url, altText: g.alt || '', sortOrder: idx, isPrimary: idx === 0, rightsStatus: 'manual_upload' as const })),
});
