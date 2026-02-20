const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export interface Category {
    _id: string;
    name: string;
    slug: string;
    description: string;
    icon: string;
    isActive: boolean;
}

export interface Service {
    _id: string;
    title: string;
    slug: string;
    category: { _id: string; name: string; slug: string; icon?: string } | string;
    shortDescription: string;
    description: string;
    image: { public_id: string; secure_url: string };
    price: string;
    isPopular: boolean;
    isActive: boolean;
    seoTitle: string;
    seoDescription: string;
    createdAt: string;
}

export interface ServiceRequest {
    _id: string;
    customerName: string;
    phone: string;
    serviceId?: string | null;
    message: string;
    status: 'pending' | 'assigned' | 'in_progress' | 'completed' | 'cancelled';
    createdAt: string;
}

export interface Blog {
    _id: string;
    title: string;
    slug: string;
    excerpt: string;
    content: string;
    image: string;
    isPublished: boolean;
    seoTitle: string;
    seoDescription: string;
    author: string;
    createdAt: string;
}

export interface AdminUser {
    id: string;
    email: string;
    role: string;
}

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
    const res = await fetch(`${API_BASE}${path}`, {
        headers: { 'Content-Type': 'application/json', ...options?.headers },
        ...options,
    });
    const data = await res.json();
    if (!res.ok) {
        const error = new Error(data.error || data.message || 'API Error') as Error & { status?: number };
        error.status = res.status;

        // If admin token is stale/invalid, clear it so layout can redirect cleanly.
        if (typeof window !== 'undefined' && res.status === 401 && path.startsWith('/admin') && path !== '/admin/login') {
            localStorage.removeItem('adminToken');
            localStorage.removeItem('adminUser');
        }

        throw error;
    }
    return data;
}

// Public API
export const getCategories = () => apiFetch<{ success: boolean; data: Category[] }>('/public/categories');
export const getCategoryBySlug = (slug: string) => apiFetch<{ success: boolean; data: Category }>(`/public/categories/${slug}`);
export const getServices = (params?: string) => apiFetch<{ success: boolean; data: Service[] }>(`/public/services${params ? '?' + params : ''}`);
export const getServiceBySlug = (slug: string) => apiFetch<{ success: boolean; data: Service }>(`/public/services/${slug}`);
export const submitRequest = (data: { customerName: string; phone: string; serviceId?: string; message: string }) =>
    apiFetch<{ success: boolean; message: string }>('/public/bookings', {
        method: 'POST', body: JSON.stringify({
            customerName: data.customerName,
            phone: data.phone,
            service: data.serviceId,
            message: data.message
        })
    });
export const getBlogs = () => apiFetch<{ success: boolean; data: Blog[] }>('/public/blog');
export const getBlogBySlug = (slug: string) => apiFetch<{ success: boolean; data: Blog }>(`/public/blog/${slug}`);
export const getLogos = () => apiFetch<{ success: boolean; data: any }>('/public/settings/logo');

// Admin API
const adminHeaders = (token: string) => ({ Authorization: `Bearer ${token}` });

export const adminLogin = (email: string, password: string) =>
    apiFetch<{ success: boolean; data: { token: string; data: AdminUser } }>('/admin/login', {
        method: 'POST', body: JSON.stringify({ email, password }),
    }).then((res) => ({
        success: res.success,
        token: res.data.token,
        data: res.data.data,
    }));

export const adminGetDashboardStats = (token: string) =>
    apiFetch<{ success: boolean; data: { totalServices: number; totalBlogs: number; totalInquiries: number; pendingInquiries: number; systemStatus: string } }>('/admin/dashboard/stats', { headers: adminHeaders(token) });

export const adminGetRequests = (token: string, status?: string) =>
    apiFetch<{ success: boolean; data: any[] }>(
        `/admin/bookings${status ? '?status=' + status : ''}`,
        { headers: adminHeaders(token) }
    );

export const adminUpdateRequestStatus = (token: string, id: string, status: string) =>
    apiFetch<{ success: boolean; data: any }>(`/admin/bookings/${id}/status`, {
        method: 'PATCH', body: JSON.stringify({ status }), headers: adminHeaders(token),
    });

export const adminDeleteRequest = (token: string, id: string) =>
    apiFetch<{ success: boolean; message: string }>(`/admin/bookings/${id}`, {
        method: 'DELETE', headers: adminHeaders(token),
    });

export const adminGetCategories = (token: string) =>
    apiFetch<{ success: boolean; data: Category[] }>('/admin/categories', { headers: adminHeaders(token) });

export const adminCreateCategory = (token: string, data: Partial<Category>) =>
    apiFetch<{ success: boolean; data: Category }>('/admin/categories', {
        method: 'POST', body: JSON.stringify(data), headers: adminHeaders(token),
    });

export const adminUpdateCategory = (token: string, id: string, data: Partial<Category>) =>
    apiFetch<{ success: boolean; data: Category }>(`/admin/categories/${id}`, {
        method: 'PUT', body: JSON.stringify(data), headers: adminHeaders(token),
    });

export const adminDeleteCategory = (token: string, id: string) =>
    apiFetch<{ success: boolean; message: string }>(`/admin/categories/${id}`, {
        method: 'DELETE', headers: adminHeaders(token),
    });

export const adminGetServices = (token: string) =>
    apiFetch<{ success: boolean; data: Service[] }>('/admin/services', { headers: adminHeaders(token) });

export const adminCreateService = (token: string, data: Partial<Service>) =>
    apiFetch<{ success: boolean; data: Service }>('/admin/services', {
        method: 'POST', body: JSON.stringify(data), headers: adminHeaders(token),
    });

export const adminUpdateService = (token: string, id: string, data: Partial<Service>) =>
    apiFetch<{ success: boolean; data: Service }>(`/admin/services/${id}`, {
        method: 'PUT', body: JSON.stringify(data), headers: adminHeaders(token),
    });

export const adminToggleServicePopular = (token: string, id: string) =>
    apiFetch<{ success: boolean; data: Service }>(`/admin/services/${id}/popular`, {
        method: 'PATCH', headers: adminHeaders(token),
    });

export const adminToggleServiceActive = (token: string, id: string) =>
    apiFetch<{ success: boolean; data: Service }>(`/admin/services/${id}/active`, {
        method: 'PATCH', headers: adminHeaders(token),
    });

export const adminDeleteService = (token: string, id: string) =>
    apiFetch<{ success: boolean; message: string }>(`/admin/services/${id}`, {
        method: 'DELETE', headers: adminHeaders(token),
    });

export const adminGetBlogs = (token: string) =>
    apiFetch<{ success: boolean; data: Blog[] }>('/admin/blog', { headers: adminHeaders(token) });

export const adminCreateBlog = (token: string, data: Partial<Blog>) =>
    apiFetch<{ success: boolean; data: Blog }>('/admin/blog', {
        method: 'POST', body: JSON.stringify(data), headers: adminHeaders(token),
    });

export const adminUpdateBlog = (token: string, id: string, data: Partial<Blog>) =>
    apiFetch<{ success: boolean; data: Blog }>(`/admin/blog/${id}`, {
        method: 'PUT', body: JSON.stringify(data), headers: adminHeaders(token),
    });

export const adminDeleteBlog = (token: string, id: string) =>
    apiFetch<{ success: boolean; message: string }>(`/admin/blog/${id}`, {
        method: 'DELETE', headers: adminHeaders(token),
    });

export const adminUploadFile = async (token: string, file: File, endpoint: string) => {
    const formData = new FormData();
    formData.append('image', file);
    const res = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || data.message || 'Upload failed');
    return data;
};

export const adminUploadLogo = async (token: string, type: string, file: File) => {
    const formData = new FormData();
    formData.append('image', file);
    const res = await fetch(`${API_BASE}/admin/settings/upload/${type}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || data.message || 'Upload failed');
    return data;
};

export const adminGetAbout = (token: string) => apiFetch<{ success: boolean; data: any }>('/admin/about', { headers: adminHeaders(token) });
export const adminUpdateAbout = (token: string, data: any) =>
    apiFetch<{ success: boolean; data: any }>('/admin/about', {
        method: 'PUT', body: JSON.stringify(data), headers: adminHeaders(token),
    });

// Admin User Management
export const adminGetUsers = (token: string) =>
    apiFetch<{ success: boolean; data: any[] }>('/admin/users', { headers: adminHeaders(token) });

export const adminCreateUser = (token: string, data: any) =>
    apiFetch<{ success: boolean; data: any }>('/admin/users', {
        method: 'POST', body: JSON.stringify(data), headers: adminHeaders(token),
    });

export const adminUpdateUser = (token: string, id: string, data: any) =>
    apiFetch<{ success: boolean; data: any }>(`/admin/users/${id}`, {
        method: 'PUT', body: JSON.stringify(data), headers: adminHeaders(token),
    });

export const adminDeleteUser = (token: string, id: string) =>
    apiFetch<{ success: boolean; message: string }>(`/admin/users/${id}`, {
        method: 'DELETE', headers: adminHeaders(token),
    });
