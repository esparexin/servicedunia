import {
  API_ENDPOINTS,
  type AboutDto,
  type AboutStatus,
  type AdminUserDto,
  type ApiSuccess,
  type BlogDto,
  type CategoryDto,
  type CreateAdminInput,
  type DashboardStatsDto,
  type HistoricalBookingDto,
  type HistoricalBookingsListDto,
  type Role,
  type ServiceDto,
  type SiteSettingsDto,
  type UpdateAboutInput,
  type UpdateAdminInput,
} from '@servicedunia/contracts';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
const ASSET_BASE = API_BASE.replace(/\/api\/?$/, '') || 'http://localhost:5000';

export type { AboutStatus, Role };

export type Category = CategoryDto;
export type Service = ServiceDto;
export type ServiceRequest = HistoricalBookingDto;
export type Blog = BlogDto;
export type AdminUser = AdminUserDto;
export type SiteSettings = SiteSettingsDto;
export type AboutData = AboutDto;
export type DashboardStats = DashboardStatsDto;

export function resolveAssetUrl(path: string): string {
  if (!path) return '';
  return path.startsWith('http') ? path : `${ASSET_BASE}${path}`;
}

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const isFormData = typeof FormData !== 'undefined' && options?.body instanceof FormData;
  const headers: HeadersInit = isFormData
    ? { ...options?.headers }
    : { 'Content-Type': 'application/json', ...options?.headers };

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

// Public API
export const getCategories = () => apiFetch<ApiSuccess<Category[]>>(API_ENDPOINTS.PUBLIC.CATEGORIES);
export const getCategoryBySlug = (slug: string) => apiFetch<ApiSuccess<Category>>(API_ENDPOINTS.PUBLIC.CATEGORY_BY_SLUG(slug));
export const getServices = (params?: string) =>
  apiFetch<ApiSuccess<Service[]>>(`${API_ENDPOINTS.PUBLIC.SERVICES}${params ? `?${params}` : ''}`);
export const getServiceBySlug = (slug: string) => apiFetch<ApiSuccess<Service>>(API_ENDPOINTS.PUBLIC.SERVICE_BY_SLUG(slug));
export const getBlogs = () => apiFetch<ApiSuccess<Blog[]>>(API_ENDPOINTS.PUBLIC.BLOGS);
export const getBlogBySlug = (slug: string) => apiFetch<ApiSuccess<Blog>>(API_ENDPOINTS.PUBLIC.BLOG_BY_SLUG(slug));
export const getLogos = () => apiFetch<ApiSuccess<SiteSettings>>(API_ENDPOINTS.PUBLIC.SETTINGS_LOGO);
export const getPublicAbout = () => apiFetch<ApiSuccess<AboutData | null>>(API_ENDPOINTS.PUBLIC.ABOUT);
export async function getPublicSettings(): Promise<SiteSettings> {
  try {
    return (await getLogos()).data || {};
  } catch {
    return {};
  }
}

// Admin API
export const adminLogin = (email: string, password: string) =>
  apiFetch<ApiSuccess<{ token: string; data: AdminUser }>>(API_ENDPOINTS.ADMIN.LOGIN, {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  }).then((res) => ({
    success: res.success,
    token: res.data.token,
    data: res.data.data,
  }));

export const adminGetDashboardStats = (token: string) =>
  apiFetch<ApiSuccess<DashboardStats>>(API_ENDPOINTS.ADMIN.DASHBOARD_STATS, { headers: adminHeaders(token) });

export const adminGetRequests = (
  token: string,
  params?: string | { status?: string; page?: number; limit?: number },
) => {
  const opts = typeof params === 'string' ? { status: params } : params || {};
  const qs = new URLSearchParams();
  if (opts.status && opts.status !== 'all') qs.set('status', opts.status);
  if (opts.page) qs.set('page', String(opts.page));
  if (opts.limit) qs.set('limit', String(opts.limit));
  const query = qs.toString();
  return apiFetch<ApiSuccess<HistoricalBookingsListDto>>(
    `${API_ENDPOINTS.ADMIN.BOOKINGS}${query ? `?${query}` : ''}`,
    { headers: adminHeaders(token) },
  );
};

export const adminUpdateRequestStatus = (token: string, id: string, status: string) =>
  apiFetch<ApiSuccess<ServiceRequest>>(API_ENDPOINTS.ADMIN.BOOKING_STATUS(id), {
    method: 'PATCH',
    body: JSON.stringify({ status }),
    headers: adminHeaders(token),
  });

export const adminDeleteRequest = (token: string, id: string) =>
  apiFetch<ApiSuccess<{ message: string }>>(API_ENDPOINTS.ADMIN.BOOKING_BY_ID(id), {
    method: 'DELETE',
    headers: adminHeaders(token),
  });

export const adminGetCategories = (token: string) =>
  apiFetch<ApiSuccess<Category[]>>(API_ENDPOINTS.ADMIN.CATEGORIES, { headers: adminHeaders(token) });

export const adminCreateCategory = (token: string, data: Partial<Category>) =>
  apiFetch<ApiSuccess<Category>>(API_ENDPOINTS.ADMIN.CATEGORIES, {
    method: 'POST',
    body: JSON.stringify(data),
    headers: adminHeaders(token),
  });

export const adminUpdateCategory = (token: string, id: string, data: Partial<Category>) =>
  apiFetch<ApiSuccess<Category>>(API_ENDPOINTS.ADMIN.CATEGORY_BY_ID(id), {
    method: 'PUT',
    body: JSON.stringify(data),
    headers: adminHeaders(token),
  });

export const adminDeleteCategory = (token: string, id: string) =>
  apiFetch<ApiSuccess<{ message: string }>>(API_ENDPOINTS.ADMIN.CATEGORY_BY_ID(id), {
    method: 'DELETE',
    headers: adminHeaders(token),
  });

export const adminGetServices = (token: string) =>
  apiFetch<ApiSuccess<Service[]>>(API_ENDPOINTS.ADMIN.SERVICES, { headers: adminHeaders(token) });

export const adminCreateService = (token: string, data: Partial<Service> & { categoryId?: string }) =>
  apiFetch<ApiSuccess<Service>>(API_ENDPOINTS.ADMIN.SERVICES, {
    method: 'POST',
    body: JSON.stringify(data),
    headers: adminHeaders(token),
  });

export const adminUpdateService = (token: string, id: string, data: Partial<Service> & { categoryId?: string }) =>
  apiFetch<ApiSuccess<Service>>(API_ENDPOINTS.ADMIN.SERVICE_BY_ID(id), {
    method: 'PUT',
    body: JSON.stringify(data),
    headers: adminHeaders(token),
  });

export const adminToggleServicePopular = (token: string, id: string) =>
  apiFetch<ApiSuccess<Service>>(API_ENDPOINTS.ADMIN.SERVICE_TOGGLE_POPULAR(id), {
    method: 'PATCH',
    headers: adminHeaders(token),
  });

export const adminToggleServiceActive = (token: string, id: string) =>
  apiFetch<ApiSuccess<Service>>(API_ENDPOINTS.ADMIN.SERVICE_TOGGLE_ACTIVE(id), {
    method: 'PATCH',
    headers: adminHeaders(token),
  });

export const adminDeleteService = (token: string, id: string) =>
  apiFetch<ApiSuccess<{ message: string }>>(API_ENDPOINTS.ADMIN.SERVICE_BY_ID(id), {
    method: 'DELETE',
    headers: adminHeaders(token),
  });

export const adminGetBlogs = (token: string) =>
  apiFetch<ApiSuccess<Blog[]>>(API_ENDPOINTS.ADMIN.BLOGS, { headers: adminHeaders(token) });

export const adminCreateBlog = (token: string, data: Partial<Blog>) =>
  apiFetch<ApiSuccess<Blog>>(API_ENDPOINTS.ADMIN.BLOGS, {
    method: 'POST',
    body: JSON.stringify(data),
    headers: adminHeaders(token),
  });

export const adminUpdateBlog = (token: string, id: string, data: Partial<Blog>) =>
  apiFetch<ApiSuccess<Blog>>(API_ENDPOINTS.ADMIN.BLOG_BY_ID(id), {
    method: 'PUT',
    body: JSON.stringify(data),
    headers: adminHeaders(token),
  });

export const adminDeleteBlog = (token: string, id: string) =>
  apiFetch<ApiSuccess<{ message: string }>>(API_ENDPOINTS.ADMIN.BLOG_BY_ID(id), {
    method: 'DELETE',
    headers: adminHeaders(token),
  });

export const adminUploadFile = (token: string, file: File, endpoint: string) => {
  const formData = new FormData();
  formData.append('image', file);
  return apiFetch<ApiSuccess<{ url: string }>>(endpoint, {
    method: 'POST',
    headers: adminHeaders(token),
    body: formData,
  });
};

export const adminUploadLogo = (token: string, type: string, file: File) =>
  adminUploadFile(token, file, API_ENDPOINTS.ADMIN.SETTINGS_UPLOAD(type));

export const adminGetAbout = (token: string) =>
  apiFetch<ApiSuccess<AboutData>>(API_ENDPOINTS.ADMIN.ABOUT, { headers: adminHeaders(token) });

export const adminUpdateAbout = (token: string, data: UpdateAboutInput) =>
  apiFetch<ApiSuccess<AboutData>>(API_ENDPOINTS.ADMIN.ABOUT, {
    method: 'PUT',
    body: JSON.stringify(data),
    headers: adminHeaders(token),
  });

// Admin User Management
export const adminGetUsers = (token: string) =>
  apiFetch<ApiSuccess<AdminUser[]>>(API_ENDPOINTS.ADMIN.USERS, { headers: adminHeaders(token) });

export const adminCreateUser = (token: string, data: CreateAdminInput) =>
  apiFetch<ApiSuccess<AdminUser>>(API_ENDPOINTS.ADMIN.USERS, {
    method: 'POST',
    body: JSON.stringify(data),
    headers: adminHeaders(token),
  });

export const adminUpdateUser = (token: string, id: string, data: UpdateAdminInput) =>
  apiFetch<ApiSuccess<AdminUser>>(API_ENDPOINTS.ADMIN.USER_BY_ID(id), {
    method: 'PUT',
    body: JSON.stringify(data),
    headers: adminHeaders(token),
  });

export const adminDeleteUser = (token: string, id: string) =>
  apiFetch<ApiSuccess<{ message: string }>>(API_ENDPOINTS.ADMIN.USER_BY_ID(id), {
    method: 'DELETE',
    headers: adminHeaders(token),
  });
