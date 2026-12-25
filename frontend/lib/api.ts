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
  type HistoricalBookingDto,
  type HistoricalBookingsListDto,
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

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
const ASSET_BASE = API_BASE.replace(/\/api\/?$/, '') || 'http://localhost:5000';

export type { AboutStatus, ContentStatus, ContentType, PaginatedList, PaginationMeta, Role };
export type AdminListParams = {
  page?: number;
  limit?: number;
  q?: string;
  status?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  [key: string]: string | number | boolean | undefined;
};

export const EMPTY_PAGINATION: PaginationMeta = {
  page: 1,
  limit: PAGINATION_DEFAULTS.DEFAULT_LIMIT,
  total: 0,
  pages: 1,
};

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
export type DashboardStats = DashboardStatsDto;

export function resolveAssetUrl(path: string): string {
  if (!path) return '';
  return path.startsWith('http') ? path : `${ASSET_BASE}${path}`;
}

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const isFormData = typeof FormData !== 'undefined' && options?.body instanceof FormData;
  const headers: HeadersInit = isFormData ? { ...options?.headers } : { 'Content-Type': 'application/json', ...options?.headers };
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = (await res.json()) as T & { error?: string; message?: string };

  if (!res.ok) {
    const error = new Error(data.error || data.message || 'API Error') as Error & { status?: number };
    error.status = res.status;
    if (typeof window !== 'undefined' && res.status === 401 && path.startsWith('/admin') && path !== API_ENDPOINTS.ADMIN.LOGIN) {
      localStorage.removeItem('adminToken');
      localStorage.removeItem('adminUser');
    }
    throw error;
  }
  return data;
}

const adminHeaders = (token: string): HeadersInit => ({ Authorization: `Bearer ${token}` });

const adminJson = <T>(method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', path: string, token: string, body?: unknown) =>
  apiFetch<ApiSuccess<T>>(path, {
    method,
    headers: adminHeaders(token),
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

async function publicGet<T>(path: string, tags: string[] = []): Promise<T> {
  const { payload } = await fetchPublicResource<T>(`${API_BASE}${path}`, {
    cacheKey: path,
    tags,
  });
  return payload;
}

// Public API (LKG-backed on transient outages; 404s propagate cleanly)
export const getCategories = () => publicGet<ApiSuccess<Category[]>>(API_ENDPOINTS.PUBLIC.CATEGORIES, ['categories']);
export const getCategoryBySlug = (slug: string) =>
  publicGet<ApiSuccess<Category>>(API_ENDPOINTS.PUBLIC.CATEGORY_BY_SLUG(slug), ['categories']);
export const getPublicBrands = (deviceType?: string) =>
  publicGet<ApiSuccess<Brand[]>>(
    `${API_ENDPOINTS.PUBLIC.BRANDS}${deviceType ? `?deviceType=${encodeURIComponent(deviceType)}` : ''}`,
    ['brands'],
  );
export const getPublicBrandBySlug = (slug: string) =>
  publicGet<ApiSuccess<Brand>>(API_ENDPOINTS.PUBLIC.BRAND_BY_SLUG(slug), ['brands']);
export const getServices = (params?: string) =>
  publicGet<ApiSuccess<Service[]>>(`${API_ENDPOINTS.PUBLIC.SERVICES}${params ? `?${params}` : ''}`, ['services']);
export const getServiceBySlug = (slug: string) =>
  publicGet<ApiSuccess<Service>>(API_ENDPOINTS.PUBLIC.SERVICE_BY_SLUG(slug), ['services']);
export const getBlogs = (params?: string) =>
  publicGet<ApiSuccess<Blog[]>>(`${API_ENDPOINTS.PUBLIC.BLOGS}${params ? `?${params}` : ''}`, ['blogs']);
export const getBlogBySlug = (slug: string) =>
  publicGet<ApiSuccess<Blog>>(API_ENDPOINTS.PUBLIC.BLOG_BY_SLUG(slug), ['blogs']);
export const getLogos = () => publicGet<ApiSuccess<SiteSettings>>(API_ENDPOINTS.PUBLIC.SETTINGS_LOGO, ['settings']);
export const getPublicAbout = () => publicGet<ApiSuccess<AboutData | null>>(API_ENDPOINTS.PUBLIC.ABOUT, ['about']);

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
  apiFetch<ApiSuccess<{ token: string; data: AdminUser }>>(API_ENDPOINTS.ADMIN.LOGIN, {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  }).then((res) => ({ success: res.success, token: res.data.token, data: res.data.data }));

export const adminGetDashboardStats = (token: string) => adminJson<DashboardStats>('GET', API_ENDPOINTS.ADMIN.DASHBOARD_STATS, token);

export const adminGetRequests = (token: string, params?: string | AdminListParams) => {
  const opts = typeof params === 'string' ? { status: params } : params || {};
  return adminJson<HistoricalBookingsListDto>('GET', `${API_ENDPOINTS.ADMIN.BOOKINGS}${buildListQueryString(opts)}`, token);
};
export const adminUpdateRequestStatus = (token: string, id: string, status: string) =>
  adminJson<ServiceRequest>('PATCH', API_ENDPOINTS.ADMIN.BOOKING_STATUS(id), token, { status });
export const adminDeleteRequest = (token: string, id: string) =>
  adminJson<{ message: string }>('DELETE', API_ENDPOINTS.ADMIN.BOOKING_BY_ID(id), token);

export const adminGetCategories = (token: string, params?: AdminListParams) =>
  adminJson<PaginatedList<Category>>('GET', `${API_ENDPOINTS.ADMIN.CATEGORIES}${buildListQueryString(params)}`, token);
export const adminCreateCategory = (token: string, data: Partial<Category>) => adminJson<Category>('POST', API_ENDPOINTS.ADMIN.CATEGORIES, token, data);
export const adminUpdateCategory = (token: string, id: string, data: Partial<Category>) => adminJson<Category>('PUT', API_ENDPOINTS.ADMIN.CATEGORY_BY_ID(id), token, data);
export const adminUpdateCategoryStatus = (token: string, id: string, status: ContentStatus) => adminJson<Category>('PATCH', API_ENDPOINTS.ADMIN.CATEGORY_STATUS(id), token, { status });
export const adminBulkUpdateCategoriesStatus = (token: string, ids: string[], status: ContentStatus) =>
  adminJson<BulkPublicationResultDto>('PATCH', API_ENDPOINTS.ADMIN.CATEGORIES_BULK_STATUS, token, { ids, status });
export const adminDeleteCategory = (token: string, id: string) => adminJson<{ message: string }>('DELETE', API_ENDPOINTS.ADMIN.CATEGORY_BY_ID(id), token);

export const adminGetServices = (token: string, params?: AdminListParams) =>
  adminJson<PaginatedList<Service>>('GET', `${API_ENDPOINTS.ADMIN.SERVICES}${buildListQueryString(params)}`, token);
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

export const adminGetBlogs = (token: string, params?: AdminListParams) =>
  adminJson<PaginatedList<Blog>>('GET', `${API_ENDPOINTS.ADMIN.BLOGS}${buildListQueryString(params)}`, token);
export const adminGetBlogPreview = (token: string, id: string) => adminJson<Blog>('GET', API_ENDPOINTS.ADMIN.BLOG_PREVIEW(id), token);
export const adminCreateBlog = (token: string, data: Partial<Blog>) => adminJson<Blog>('POST', API_ENDPOINTS.ADMIN.BLOGS, token, data);
export const adminUpdateBlog = (token: string, id: string, data: Partial<Blog>) => adminJson<Blog>('PUT', API_ENDPOINTS.ADMIN.BLOG_BY_ID(id), token, data);
export const adminUpdateBlogStatus = (token: string, id: string, status: ContentStatus) =>
  adminJson<Blog>('PATCH', API_ENDPOINTS.ADMIN.BLOG_STATUS(id), token, { status });
export const adminBulkUpdateBlogsStatus = (token: string, ids: string[], status: ContentStatus) =>
  adminJson<BulkPublicationResultDto>('PATCH', API_ENDPOINTS.ADMIN.BLOGS_BULK_STATUS, token, { ids, status });
export const adminGetPublicationAudit = (token: string, params?: AdminListParams) =>
  adminJson<PaginatedList<PublicationAuditLogDto>>('GET', `${API_ENDPOINTS.ADMIN.PUBLICATION_AUDIT}${buildListQueryString(params)}`, token);
export const adminDeleteBlog = (token: string, id: string) => adminJson<{ message: string }>('DELETE', API_ENDPOINTS.ADMIN.BLOG_BY_ID(id), token);

export const adminUploadFile = (token: string, file: File, endpoint: string) => {
  const formData = new FormData();
  formData.append('image', file);
  return apiFetch<ApiSuccess<{ url: string; public_id?: string }>>(endpoint, { method: 'POST', headers: adminHeaders(token), body: formData });
};
export const adminGetSettings = (token: string) => adminJson<SiteSettings>('GET', API_ENDPOINTS.ADMIN.SETTINGS, token);
export const adminUpdateSettings = (token: string, data: UpdateSiteSettingsInput) => adminJson<SiteSettings>('PUT', API_ENDPOINTS.ADMIN.SETTINGS, token, data);
export const adminUploadLogo = (token: string, type: string, file: File) => adminUploadFile(token, file, API_ENDPOINTS.ADMIN.SETTINGS_UPLOAD(type));
export const adminGetAbout = (token: string) => adminJson<AboutData>('GET', API_ENDPOINTS.ADMIN.ABOUT, token);
export const adminUpdateAbout = (token: string, data: UpdateAboutInput) => adminJson<AboutData>('PUT', API_ENDPOINTS.ADMIN.ABOUT, token, data);
export const adminUpdateAboutStatus = (token: string, status: AboutStatus) =>
  adminJson<AboutData>('PATCH', API_ENDPOINTS.ADMIN.ABOUT_STATUS, token, { status });

export const adminGetUsers = (token: string, params?: AdminListParams) =>
  adminJson<PaginatedList<AdminUser>>('GET', `${API_ENDPOINTS.ADMIN.USERS}${buildListQueryString(params)}`, token);
export const adminCreateUser = (token: string, data: CreateAdminInput) => adminJson<AdminUser>('POST', API_ENDPOINTS.ADMIN.USERS, token, data);
export const adminUpdateUser = (token: string, id: string, data: UpdateAdminInput) => adminJson<AdminUser>('PUT', API_ENDPOINTS.ADMIN.USER_BY_ID(id), token, data);
export const adminDeleteUser = (token: string, id: string) => adminJson<{ message: string }>('DELETE', API_ENDPOINTS.ADMIN.USER_BY_ID(id), token);
