'use client';
import { useEffect, useState } from 'react';
import { adminGetDashboardStats } from '@/lib/api';
import Link from 'next/link';

export default function AdminDashboardPage() {
    const [stats, setStats] = useState<any>({});
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');

    useEffect(() => {
        const token = localStorage.getItem('adminToken');
        if (!token) {
            setLoadError('Admin session is missing. Please login again.');
            setLoading(false);
            return;
        }

        setLoadError('');
        adminGetDashboardStats(token)
            .then(res => { setStats(res.data || {}); })
            .catch((err: unknown) => {
                setLoadError(err instanceof Error ? err.message : 'Failed to load dashboard data');
            })
            .finally(() => setLoading(false));
    }, []);

    const statCards = [
        { label: 'Total Services', value: stats.totalServices ?? 0, icon: '🔧', color: 'bg-blue-100 text-blue-900', border: 'border-blue-200' },
        { label: 'Total Blogs', value: stats.totalBlogs ?? 0, icon: '📝', color: 'bg-indigo-100 text-indigo-900', border: 'border-indigo-200' },
        { label: 'Total Inquiries', value: stats.totalInquiries ?? 0, icon: '📩', color: 'bg-green-100 text-green-900', border: 'border-green-200' },
        { label: 'Pending Inquiries', value: stats.pendingInquiries ?? 0, icon: '⏳', color: 'bg-orange-100 text-orange-900', border: 'border-orange-200' },
        { label: 'System Status', value: stats.systemStatus ?? 'Offline', icon: '🟢', color: 'bg-emerald-100 text-emerald-900', border: 'border-emerald-200', text: 'text-lg' },
    ];

    return (
        <div className="space-y-8">
            <div className="flex flex-col gap-2">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-blue-900">Welcome to ServiceDunia Admin</h1>
                <p className="text-gray-600 font-medium">Here's what's happening today.</p>
            </div>

            {loadError && (
                <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm font-semibold">
                    {loadError}
                </div>
            )}

            {loading ? (
                <div className="h-40 flex items-center justify-center bg-white rounded-2xl border border-blue-100 shadow-sm">
                    <p className="text-blue-600 font-bold animate-pulse">Loading dashboard metrics...</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 sm:gap-6">
                    {statCards.map(c => (
                        <div key={c.label} className={`bg-white rounded-2xl p-6 flex flex-col gap-3 border ${c.border} shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group`}>
                            <div className="absolute -right-4 -top-4 opacity-10 blur-sm transform group-hover:scale-110 transition-transform">
                                <span className="text-8xl">{c.icon}</span>
                            </div>
                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl ${c.color} shadow-sm`}>
                                {c.icon}
                            </div>
                            <div>
                                <p className="text-gray-500 font-medium text-sm mb-1">{c.label}</p>
                                <p className={`font-extrabold text-gray-900 ${c.text || 'text-3xl sm:text-4xl'}`}>{c.value}</p>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <div className="pt-6">
                <h2 className="text-xl font-bold text-blue-900 mb-6">Quick Actions</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                    {[
                        { href: '/admin/inquiries', label: 'Manage Inquiries', icon: '📩', desc: 'View and reply to customer requests' },
                        { href: '/admin/services', label: 'Manage Services', icon: '🔧', desc: 'Add or update service offerings' },
                        { href: '/admin/blogs', label: 'Publish Blog', icon: '📝', desc: 'Write a new SEO-friendly post' },
                        { href: '/admin/settings', label: 'Site Settings', icon: '⚙️', desc: 'Update logos and configuration' },
                    ].map(q => (
                        <Link key={q.href} href={q.href} className="bg-white border border-blue-100 rounded-2xl p-6 flex items-start gap-4 hover:border-blue-300 hover:shadow-md transition-all group">
                            <span className="text-3xl p-3 bg-blue-50 rounded-xl group-hover:bg-blue-100 transition-colors">{q.icon}</span>
                            <div>
                                <h3 className="font-bold text-blue-900 mb-1 group-hover:text-blue-700 transition-colors">{q.label}</h3>
                                <p className="text-gray-500 text-xs sm:text-sm leading-relaxed">{q.desc}</p>
                            </div>
                        </Link>
                    ))}
                </div>
            </div>
        </div>
    );
}
