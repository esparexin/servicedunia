import {
  API_ENDPOINTS,
  PAGINATION_DEFAULTS,
  type AboutDto,
  type AboutStatus,
  type AdminUserDto,
  type ApiSuccess,
  type BlogDto,
  type BulkPublicationResultDto,
  type CategoryDto,
  type ContentStatus,
  type ContentType,
  type CreateAdminInput,
  type DashboardStatsDto,
  type DeviceBrandDto,
  type DeviceModelDto,
  type HistoricalBookingDto,
  type HistoricalBookingsListDto,
  type GalleryImageDto,
  type MediaTarget,
  type MediaUploadResultDto,
  type PaginatedList,
  type PaginationMeta,
  type PublicationAuditLogDto,
  type Role,
  type ServiceDto,
  type SiteSettingsDto,
  type UpdateAboutInput,
  type UpdateAdminInput,
  type UpdateSiteSettingsInput,
} from '@servicedunia/contracts';
import { fetchPublicResource, isNotFoundError } from './public-cache';
import { API_BASE, requestJson, resolveAssetUrl } from './http-client';

export { resolveAssetUrl };
export type { AboutStatus, ContentStatus, ContentType, GalleryImageDto, MediaTarget, PaginatedList, PaginationMeta, Role };
export type AdminListParams = { page?: number; limit?: number; q?: string; status?: string; sortBy?: string; sortOrder?: 'asc' | 'desc'; [key: string]: string | number | boolean | undefined };

const isRecord = (v: unknown): v is Record<string, unknown> => Boolean(v && typeof v === 'object' && !Array.isArray(v));
const isPaginatedData = (d: unknown) => isRecord(d) && Array.isArray(d.items);

export const EMPTY_PAGINATION: PaginationMeta = { page: 1, limit: PAGINATION_DEFAULTS.DEFAULT_LIMIT, total: 0, pages: 1 };

export function buildListQueryString(params?: AdminListParams): string {
  if (!params) return '';
  const qs = new URLSearchParams();
  for (const [key, raw] of Object.entries(params)) {
    if (raw === undefined || raw === '' || raw === 'all') continue;
    qs.set(key, String(raw));
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}
export type Category = CategoryDto;
export type Service = ServiceDto;
export type ServiceRequest = HistoricalBookingDto;
export type Blog = BlogDto;
export type AdminUser = AdminUserDto;
export type SiteSettings = SiteSettingsDto;
export type AboutData = AboutDto;
export type Brand = DeviceBrandDto;
export type DeviceModel = DeviceModelDto;
export type DashboardStats = DashboardStatsDto;

const adminHeaders = (token: string): HeadersInit => ({ Authorization: `Bearer ${token}` });

const adminJson = <T>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  token: string,
  body?: unknown,
  signal?: AbortSignal,
) =>
  requestJson<ApiSuccess<T>>(path, {
    method,
    headers: adminHeaders(token),
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    ...(signal ? { signal } : {}),
  });

async function publicGet<T>(path: string, tags: string[] = [], validateData?: (data: unknown) => boolean): Promise<T> {
  const { payload } = await fetchPublicResource<T>(`${API_BASE}${path}`, {
    cacheKey: path,
    tags,
    validatePayload: (raw) =>
      isRecord(raw) && 'data' in raw && (validateData ? validateData(raw.data) : true),
  });
  return payload;
}

// Public API (LKG-backed on transient outages; 404s propagate cleanly)
export const getCategories = () => publicGet<ApiSuccess<Category[]>>(API_ENDPOINTS.PUBLIC.CATEGORIES, ['categories'], Array.isArray);
export const getCategoryBySlug = (slug: string) =>
  publicGet<ApiSuccess<Category>>(API_ENDPOINTS.PUBLIC.CATEGORY_BY_SLUG(slug), ['categories'], isRecord);
export const getPublicBrands = (deviceType?: string) =>
  publicGet<ApiSuccess<Brand[]>>(
    `${API_ENDPOINTS.PUBLIC.BRANDS}${deviceType ? `?deviceType=${encodeURIComponent(deviceType)}` : ''}`,
    ['brands'],
    Array.isArray,
  );
export const getPublicBrandBySlug = (slug: string) =>
  publicGet<ApiSuccess<Brand>>(API_ENDPOINTS.PUBLIC.BRAND_BY_SLUG(slug), ['brands'], isRecord);
export const getPublicModels = (params?: AdminListParams) =>
  publicGet<ApiSuccess<PaginatedList<DeviceModel>>>(`${API_ENDPOINTS.PUBLIC.MODELS}${buildListQueryString(params)}`, ['models'], isPaginatedData);
export const getServices = (params?: string) =>
  publicGet<ApiSuccess<Service[]>>(`${API_ENDPOINTS.PUBLIC.SERVICES}${params ? `?${params}` : ''}`, ['services'], Array.isArray);
export const getServiceBySlug = (slug: string) =>
  publicGet<ApiSuccess<Service>>(API_ENDPOINTS.PUBLIC.SERVICE_BY_SLUG(slug), ['services'], isRecord);
export const getBlogs = (params?: string) =>
  publicGet<ApiSuccess<Blog[]>>(`${API_ENDPOINTS.PUBLIC.BLOGS}${params ? `?${params}` : ''}`, ['blogs'], Array.isArray);
export const getBlogsPaginated = (params?: AdminListParams) =>
  publicGet<ApiSuccess<PaginatedList<Blog>>>(
    `${API_ENDPOINTS.PUBLIC.BLOGS}${buildListQueryString({ ...params, paginated: true })}`,
    ['blogs'],
    isPaginatedData,
  );
export const getBlogBySlug = (slug: string) =>
  publicGet<ApiSuccess<Blog>>(API_ENDPOINTS.PUBLIC.BLOG_BY_SLUG(slug), ['blogs'], isRecord);
export const getLogos = () => publicGet<ApiSuccess<SiteSettings>>(API_ENDPOINTS.PUBLIC.SETTINGS_LOGO, ['settings'], isRecord);
export const getPublicAbout = () => publicGet<ApiSuccess<AboutData | null>>(API_ENDPOINTS.PUBLIC.ABOUT, ['about'], (d) => d === null || isRecord(d));

export async function getPublicSettingsStrict(): Promise<SiteSettings> {
  return (await getLogos()).data || {};
}

export async function getPublicSettings(): Promise<SiteSettings> {
  try {
    return (await getLogos()).data || {};
  } catch {
    return {};
  }
}

export async function tryFetchPublicList<T>(
  fetcher: () => Promise<ApiSuccess<T[]>>,
): Promise<{ data: T[]; unavailable: boolean }> {
  try {
    const res = await fetcher();
    return { data: res.data || [], unavailable: false };
  } catch (err) {
    if (isNotFoundError(err)) {
      return { data: [], unavailable: false };
    }
    return { data: [], unavailable: true };
  }
}

// Admin API
export const adminLogin = (email: string, password: string) =>
  requestJson<ApiSuccess<{ token: string; data: AdminUser }>>(API_ENDPOINTS.ADMIN.LOGIN, {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  }).then((res) => ({ success: res.success, token: res.data.token, data: res.data.data }));

export const adminLogout = (token: string) =>
  adminJson<{ message: string }>('POST', API_ENDPOINTS.ADMIN.LOGOUT, token);

export const adminGetDashboardStats = (token: string, signal?: AbortSignal) => adminJson<DashboardStats>('GET', API_ENDPOINTS.ADMIN.DASHBOARD_STATS, token, undefined, signal);

export const adminGetRequests = (token: string, params?: string | AdminListParams, signal?: AbortSignal) => {
  const opts = typeof params === 'string' ? { status: params } : params || {};
  return adminJson<HistoricalBookingsListDto>('GET', `${API_ENDPOINTS.ADMIN.BOOKINGS}${buildListQueryString(opts)}`, token, undefined, signal);
};
export const adminUpdateRequestStatus = (token: string, id: string, status: string) =>
  adminJson<ServiceRequest>('PATCH', API_ENDPOINTS.ADMIN.BOOKING_STATUS(id), token, { status });
export const adminDeleteRequest = (token: string, id: string) =>
  adminJson<{ message: string }>('DELETE', API_ENDPOINTS.ADMIN.BOOKING_BY_ID(id), token);

export const adminGetCategories = (token: string, params?: AdminListParams, signal?: AbortSignal) =>
  adminJson<PaginatedList<Category>>('GET', `${API_ENDPOINTS.ADMIN.CATEGORIES}${buildListQueryString(params)}`, token, undefined, signal);
export const adminCreateCategory = (token: string, data: Partial<Category>) => adminJson<Category>('POST', API_ENDPOINTS.ADMIN.CATEGORIES, token, data);
export const adminUpdateCategory = (token: string, id: string, data: Partial<Category>) => adminJson<Category>('PUT', API_ENDPOINTS.ADMIN.CATEGORY_BY_ID(id), token, data);
export const adminUpdateCategoryStatus = (token: string, id: string, status: ContentStatus) => adminJson<Category>('PATCH', API_ENDPOINTS.ADMIN.CATEGORY_STATUS(id), token, { status });
export const adminBulkUpdateCategoriesStatus = (token: string, ids: string[], status: ContentStatus) =>
  adminJson<BulkPublicationResultDto>('PATCH', API_ENDPOINTS.ADMIN.CATEGORIES_BULK_STATUS, token, { ids, status });
export const adminDeleteCategory = (token: string, id: string) => adminJson<{ message: string }>('DELETE', API_ENDPOINTS.ADMIN.CATEGORY_BY_ID(id), token);

export const adminGetServices = (token: string, params?: AdminListParams, signal?: AbortSignal) =>
  adminJson<PaginatedList<Service>>('GET', `${API_ENDPOINTS.ADMIN.SERVICES}${buildListQueryString(params)}`, token, undefined, signal);
export const adminCreateService = (token: string, data: Partial<Service> & { categoryId?: string }) =>
  adminJson<Service>('POST', API_ENDPOINTS.ADMIN.SERVICES, token, data);
export const adminUpdateService = (token: string, id: string, data: Partial<Service> & { categoryId?: string }) =>
  adminJson<Service>('PUT', API_ENDPOINTS.ADMIN.SERVICE_BY_ID(id), token, data);
export const adminUpdateServiceStatus = (token: string, id: string, status: ContentStatus) =>
  adminJson<Service>('PATCH', API_ENDPOINTS.ADMIN.SERVICE_STATUS(id), token, { status });
export const adminBulkUpdateServicesStatus = (token: string, ids: string[], status: ContentStatus) =>
  adminJson<BulkPublicationResultDto>('PATCH', API_ENDPOINTS.ADMIN.SERVICES_BULK_STATUS, token, { ids, status });
export const adminToggleServicePopular = (token: string, id: string) => adminJson<Service>('PATCH', API_ENDPOINTS.ADMIN.SERVICE_TOGGLE_POPULAR(id), token);
export const adminDeleteService = (token: string, id: string) => adminJson<{ message: string }>('DELETE', API_ENDPOINTS.ADMIN.SERVICE_BY_ID(id), token);

export const adminGetBlogs = (token: string, params?: AdminListParams, signal?: AbortSignal) =>
  adminJson<PaginatedList<Blog>>('GET', `${API_ENDPOINTS.ADMIN.BLOGS}${buildListQueryString(params)}`, token, undefined, signal);
export const adminGetBlogPreview = (token: string, id: string) => adminJson<Blog>('GET', API_ENDPOINTS.ADMIN.BLOG_PREVIEW(id), token);
export const adminCreateBlog = (token: string, data: Partial<Blog>) => adminJson<Blog>('POST', API_ENDPOINTS.ADMIN.BLOGS, token, data);
export const adminUpdateBlog = (token: string, id: string, data: Partial<Blog>) => adminJson<Blog>('PUT', API_ENDPOINTS.ADMIN.BLOG_BY_ID(id), token, data);
export const adminUpdateBlogStatus = (token: string, id: string, status: ContentStatus) =>
  adminJson<Blog>('PATCH', API_ENDPOINTS.ADMIN.BLOG_STATUS(id), token, { status });
export const adminBulkUpdateBlogsStatus = (token: string, ids: string[], status: ContentStatus) =>
  adminJson<BulkPublicationResultDto>('PATCH', API_ENDPOINTS.ADMIN.BLOGS_BULK_STATUS, token, { ids, status });
export const adminGetPublicationAudit = (token: string, params?: AdminListParams, signal?: AbortSignal) =>
  adminJson<PaginatedList<PublicationAuditLogDto>>('GET', `${API_ENDPOINTS.ADMIN.PUBLICATION_AUDIT}${buildListQueryString(params)}`, token, undefined, signal);
export const adminDeleteBlog = (token: string, id: string) => adminJson<{ message: string }>('DELETE', API_ENDPOINTS.ADMIN.BLOG_BY_ID(id), token);

export const adminUploadFile = (token: string, file: File, endpoint: string) => {
  const formData = new FormData();
  formData.append('image', file);
  return requestJson<ApiSuccess<{ url: string; public_id?: string; width?: number; height?: number }>>(endpoint, {
    method: 'POST',
    headers: adminHeaders(token),
    body: formData,
  });
};

export const adminUploadMedia = (token: string, file: File, target: MediaTarget, filename?: string, signal?: AbortSignal) => {
  const formData = new FormData();
  formData.append('target', target);
  if (filename?.trim()) formData.append('filename', filename.trim());
  formData.append('image', file);
  return requestJson<ApiSuccess<MediaUploadResultDto>>(API_ENDPOINTS.ADMIN.MEDIA_UPLOAD, {
    method: 'POST',
    headers: adminHeaders(token),
    body: formData,
    signal,
  });
};

export const adminCleanupMedia = (token: string, publicId: string) =>
  adminJson<{ deleted: boolean; reason?: string }>('POST', API_ENDPOINTS.ADMIN.MEDIA_CLEANUP, token, {
    public_id: publicId,
  });
export const adminGetSettings = (token: string, signal?: AbortSignal) =>
  adminJson<SiteSettings>('GET', API_ENDPOINTS.ADMIN.SETTINGS, token, undefined, signal);
export const adminUpdateSettings = (token: string, data: UpdateSiteSettingsInput) => adminJson<SiteSettings>('PUT', API_ENDPOINTS.ADMIN.SETTINGS, token, data);
export const adminUploadLogo = (token: string, type: string, file: File) => adminUploadFile(token, file, API_ENDPOINTS.ADMIN.SETTINGS_UPLOAD(type));
export const adminGetAbout = (token: string, signal?: AbortSignal) =>
  adminJson<AboutData>('GET', API_ENDPOINTS.ADMIN.ABOUT, token, undefined, signal);
export const adminUpdateAbout = (token: string, data: UpdateAboutInput) => adminJson<AboutData>('PUT', API_ENDPOINTS.ADMIN.ABOUT, token, data);
export const adminUpdateAboutStatus = (token: string, status: AboutStatus) =>
  adminJson<AboutData>('PATCH', API_ENDPOINTS.ADMIN.ABOUT_STATUS, token, { status });

export const adminGetUsers = (token: string, params?: AdminListParams, signal?: AbortSignal) =>
  adminJson<PaginatedList<AdminUser>>('GET', `${API_ENDPOINTS.ADMIN.USERS}${buildListQueryString(params)}`, token, undefined, signal);
export const adminCreateUser = (token: string, data: CreateAdminInput) => adminJson<AdminUser>('POST', API_ENDPOINTS.ADMIN.USERS, token, data);
export const adminUpdateUser = (token: string, id: string, data: UpdateAdminInput) => adminJson<AdminUser>('PUT', API_ENDPOINTS.ADMIN.USER_BY_ID(id), token, data);
export const adminDeleteUser = (token: string, id: string) => adminJson<{ message: string }>('DELETE', API_ENDPOINTS.ADMIN.USER_BY_ID(id), token);
