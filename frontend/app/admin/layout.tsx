'use client';
import { useState, useEffect, createContext, useContext, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';

interface AdminUser {
    id?: string;
    name?: string;
    email: string;
    role: string;
}

interface AuthCtx {
    token: string | null;
    admin: AdminUser | null;
    logout: () => void;
}

const AuthContext = createContext<AuthCtx>({ token: null, admin: null, logout: () => { } });
export const useAuth = () => useContext(AuthContext);

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();

    const [token, setToken] = useState<string | null>(null);
    const [admin, setAdmin] = useState<AdminUser | null>(null);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [authState, setAuthState] = useState<'checking' | 'authenticated' | 'unauthenticated'>('checking');

    const isLoginRoute = pathname?.startsWith('/admin/login');
    const navItems = [
        { href: '/admin/dashboard', label: 'Dashboard' },
        { href: '/admin/inquiries', label: 'Inquiries' },
        { href: '/admin/services', label: 'Services' },
        { href: '/admin/categories', label: 'Categories' },
        { href: '/admin/blogs', label: 'Blogs' },
        { href: '/admin/about', label: 'About Us' },
        { href: '/admin/settings', label: 'Settings' },
        { href: '/admin/users', label: 'Users' },
    ];

    const currentSection = navItems.find((item) => pathname.startsWith(item.href))?.label || 'Admin Dashboard';

    useEffect(() => {
        const t = localStorage.getItem('adminToken');
        const a = localStorage.getItem('adminUser');
        const hasValidToken = !!t && t !== 'undefined' && t !== 'null';

        if (hasValidToken && a) {
            try {
                const parsed = JSON.parse(a);
                // Backward compatibility for previously broken login shape:
                // { data: { ...adminUser }, token: "..." }
                const normalizedAdmin = parsed?.data && parsed?.token ? parsed.data : parsed;

                if (normalizedAdmin?.email && normalizedAdmin?.role) {
                    setToken(t);
                    setAdmin(normalizedAdmin);
                    setAuthState('authenticated');
                    return;
                }
            } catch {
                // fall through to reset auth state
            }
        }

        setToken(null);
        setAdmin(null);
        localStorage.removeItem('adminToken');
        localStorage.removeItem('adminUser');
        setAuthState('unauthenticated');
    }, [pathname]);

    useEffect(() => {
        if (authState === 'unauthenticated' && !isLoginRoute) {
            router.replace('/admin/login');
        }
    }, [authState, isLoginRoute, router]);

    const logout = useCallback(() => {
        localStorage.removeItem('adminToken');
        localStorage.removeItem('adminUser');
        setToken(null);
        setAdmin(null);
        setAuthState('unauthenticated');
        router.replace('/admin/login');
    }, [router]);

    if (isLoginRoute) return <>{children}</>;

    if (authState === 'checking') {
        return (
            <div className="min-h-screen bg-slate-100 flex items-center justify-center">
                <div className="text-slate-700 font-semibold">Loading admin panel...</div>
            </div>
        );
    }

    if (authState === 'unauthenticated' && !isLoginRoute) {
        return (
            <div className="min-h-screen bg-slate-100 flex items-center justify-center">
                <div className="text-slate-700 font-semibold">Redirecting to login...</div>
            </div>
        );
    }

    return (
        <AuthContext.Provider value={{ token, admin, logout }}>
            <div className="min-h-screen bg-slate-100 text-slate-900">
                <div className="flex min-h-screen">
                    <aside className={`fixed inset-y-0 left-0 z-40 w-64 bg-slate-900 text-slate-100 transform transition-transform duration-300 ease-in-out ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:static lg:z-auto flex flex-col`}>
                        <div className="px-6 py-5 border-b border-slate-700">
                            <p className="text-xs uppercase tracking-wide text-slate-400">Admin</p>
                            <h2 className="mt-1 text-lg font-semibold">Dashboard</h2>
                        </div>

                        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5">
                            {navItems.map((item) => {
                                const isActive = pathname.startsWith(item.href);
                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        className={`block rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${isActive ? 'bg-slate-700 text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'}`}
                                        onClick={() => setSidebarOpen(false)}
                                    >
                                        {item.label}
                                    </Link>
                                );
                            })}
                        </nav>

                        <div className="border-t border-slate-700 px-6 py-4 text-xs text-slate-400">
                            Role: <span className="text-slate-200 font-medium">{admin?.role || 'Admin'}</span>
                        </div>
                    </aside>

                    {sidebarOpen && (
                        <button
                            type="button"
                            aria-label="Close sidebar"
                            className="fixed inset-0 z-30 bg-black/30 lg:hidden"
                            onClick={() => setSidebarOpen(false)}
                        />
                    )}

                    <div className="flex min-w-0 flex-1 flex-col">
                        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
                            <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <button
                                        type="button"
                                        aria-label="Toggle sidebar"
                                        onClick={() => setSidebarOpen((value) => !value)}
                                        className="rounded-md border border-slate-300 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
                                    >
                                        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                                        </svg>
                                    </button>
                                    <h1 className="text-lg font-semibold text-slate-900">{currentSection}</h1>
                                </div>

                                <div className="flex items-center gap-3">
                                    <div className="hidden sm:block text-right">
                                        <p className="text-sm font-medium text-slate-900">{admin?.name || 'Administrator'}</p>
                                        <p className="text-xs text-slate-500">{admin?.email}</p>
                                    </div>
                                    <button
                                        onClick={logout}
                                        className="rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
                                    >
                                        Logout
                                    </button>
                                </div>
                            </div>
                        </header>

                        <main className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8">
                            <div className="mx-auto max-w-7xl">
                                {children}
                            </div>
                        </main>
                    </div>
                </div>
            </div>
        </AuthContext.Provider>
    );
}
