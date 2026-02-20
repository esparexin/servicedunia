'use client';
import { useState, useEffect, createContext, useContext, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';

interface AuthCtx {
    token: string | null;
    admin: { id?: string; name?: string; email: string; role: string } | null;
    logout: () => void;
}

const AuthContext = createContext<AuthCtx>({ token: null, admin: null, logout: () => { } });
export const useAuth = () => useContext(AuthContext);

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();

    const [token, setToken] = useState<string | null>(null);
    const [admin, setAdmin] = useState<{ id?: string; name?: string; email: string; role: string } | null>(null);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [authState, setAuthState] = useState<'checking' | 'authenticated' | 'unauthenticated'>('checking');

    const isLoginRoute = pathname?.startsWith('/admin/login');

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

    const navItems = [
        { href: '/admin/dashboard', icon: '📊', label: 'Dashboard' },
        { href: '/admin/inquiries', icon: '📩', label: 'Inquiries' },
        { href: '/admin/services', icon: '🔧', label: 'Services' },
        { href: '/admin/categories', icon: '📂', label: 'Categories' },
        { href: '/admin/blogs', icon: '📝', label: 'Blogs' },
        { href: '/admin/about', icon: '🏢', label: 'About Us' },
        { href: '/admin/settings', icon: '⚙️', label: 'Settings' },
        { href: '/admin/users', icon: '👤', label: 'Users' },
    ];

    if (isLoginRoute) return <>{children}</>;

    if (authState === 'checking') {
        return (
            <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
                <div className="animate-pulse text-blue-900 font-bold">Loading Admin...</div>
            </div>
        );
    }

    if (authState === 'unauthenticated' && !isLoginRoute) {
        return (
            <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
                <div className="animate-pulse text-blue-900 font-bold">Redirecting to Login...</div>
            </div>
        );
    }

    return (
        <AuthContext.Provider value={{ token, admin, logout }}>
            <div className="min-h-screen flex bg-[#F8FAFC]">
                <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-blue-100 shadow-sm transform transition-transform duration-300 ease-in-out ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:static flex flex-col`}>
                    <div className="p-6 border-b border-blue-50 flex flex-col items-center">
                        <Image src="/logo.png" alt="ServiceDunia Logo" width={180} height={50} className="h-10 w-auto mb-2" priority />
                        <span className="bg-orange-100 text-orange-700 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">{admin?.role || 'Admin'}</span>
                    </div>

                    <nav className="flex-1 overflow-y-auto p-4 space-y-2">
                        {navItems.map(n => {
                            const isActive = pathname.startsWith(n.href);
                            return (
                                <Link
                                    key={n.href}
                                    href={n.href}
                                    className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-semibold text-[15px] ${isActive ? 'bg-blue-600 text-white shadow-md shadow-blue-200' : 'text-gray-600 hover:bg-blue-50 hover:text-blue-900'}`}
                                    onClick={() => setSidebarOpen(false)}
                                >
                                    <span className="text-lg">{n.icon}</span>
                                    {n.label}
                                </Link>
                            );
                        })}
                    </nav>

                    <div className="p-4 border-t border-blue-50 bg-gray-50/50">
                        <div className="px-4 py-3 mb-3 bg-white rounded-xl border border-blue-100 shadow-sm">
                            <p className="text-xs text-gray-500 font-medium truncate">Logged in as</p>
                            <p className="text-sm text-blue-900 font-bold truncate">{admin?.email}</p>
                        </div>
                        <button onClick={logout} className="w-full flex items-center justify-center gap-2 px-4 py-3 text-sm font-bold text-red-600 bg-red-50 hover:bg-red-100 rounded-xl transition-colors">
                            🚪 Logout
                        </button>
                    </div>
                </aside>

                {sidebarOpen && <div className="fixed inset-0 z-40 bg-blue-900/20 backdrop-blur-sm lg:hidden" onClick={() => setSidebarOpen(false)} />}

                <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
                    <header className="bg-white border-b border-blue-100 px-6 py-4 flex items-center justify-between sticky top-0 z-30 shadow-sm">
                        <div className="flex items-center gap-4">
                            <button onClick={() => setSidebarOpen(v => !v)} className="lg:hidden p-2 text-blue-900 hover:bg-blue-50 rounded-lg transition-colors">
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                                </svg>
                            </button>
                            <h1 className="text-xl font-bold text-blue-900 hidden sm:block">
                                {navItems.find(n => pathname.startsWith(n.href))?.label || 'Overview'}
                            </h1>
                        </div>
                        <div className="flex items-center gap-4">
                            <Link href="/" target="_blank" className="text-sm font-bold text-orange-600 hover:text-orange-700 bg-orange-50 px-4 py-2 rounded-lg transition-colors flex items-center gap-2">
                                <span>🌐</span> View Site
                            </Link>
                        </div>
                    </header>
                    <section className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8">
                        <div className="max-w-7xl mx-auto">
                            {children}
                        </div>
                    </section>
                </div>
            </div>
        </AuthContext.Provider>
    );
}
