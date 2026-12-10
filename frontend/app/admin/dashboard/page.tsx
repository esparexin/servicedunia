'use client';

import Link from 'next/link';
import type { DashboardStatsDto } from '@servicedunia/contracts';
import { adminGetDashboardStats } from '@/lib/api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { SectionCard } from '@/components/ui/Card';
import { StateBanner } from '@/components/ui/StateBanner';

const INITIAL_STATS: DashboardStatsDto = {
  totalServices: 0,
  totalBlogs: 0,
  totalInquiries: 0,
  pendingInquiries: 0,
  monthlyBookingsChart: [],
  systemStatus: 'Loading',
};

export default function AdminDashboardPage() {
  const { token } = useAdminAuth();
  const { data: stats, loading, error } = useAsyncResource(
    () => adminGetDashboardStats(token || '').then((res) => res.data),
    INITIAL_STATS,
    [token],
    Boolean(token),
  );

  const statCards = [
    { label: 'Total Services', value: stats.totalServices, icon: '🔧', border: 'border-blue-200' },
    { label: 'Total Blogs', value: stats.totalBlogs, icon: '📝', border: 'border-indigo-200' },
    { label: 'Historical Inquiries', value: stats.totalInquiries, icon: '📩', border: 'border-green-200' },
    { label: 'Pending Inquiries', value: stats.pendingInquiries, icon: '⏳', border: 'border-orange-200' },
    { label: 'System Status', value: stats.systemStatus, icon: '🟢', border: 'border-emerald-200' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-blue-900">ServiceDunia Admin Overview</h1>
        <p className="text-slate-600 text-sm sm:text-base">Manage website content, services, SEO, and settings.</p>
      </div>

      {error && <StateBanner tone="error" message={error} />}

      {loading ? (
        <StateBanner tone="loading" message="Loading dashboard metrics..." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {statCards.map((c) => (
            <SectionCard key={c.label} className={`border ${c.border}`}>
              <span aria-hidden="true" className="text-2xl block mb-2">{c.icon}</span>
              <p className="text-slate-600 font-medium text-xs uppercase tracking-wide">{c.label}</p>
              <p className="font-extrabold text-slate-900 text-2xl sm:text-3xl mt-1">{c.value}</p>
            </SectionCard>
          ))}
        </div>
      )}

      <div>
        <h2 className="text-xl font-bold text-blue-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { href: '/admin/services', label: 'Manage Services', icon: '🔧', desc: 'Add or update service offerings' },
            { href: '/admin/blogs', label: 'Manage Content', icon: '📝', desc: 'Publish blogs and knowledge guides' },
            { href: '/admin/about', label: 'Edit About Us', icon: '🏢', desc: 'Maintain company story and coverage' },
            { href: '/admin/settings', label: 'Site Settings', icon: '⚙️', desc: 'Configure brand logos and site details' },
          ].map((q) => (
            <Link key={q.href} href={q.href} className="bg-white border border-blue-100 rounded-2xl p-5 flex items-start gap-3 hover:border-blue-300 shadow-sm transition-all">
              <span aria-hidden="true" className="text-2xl p-2.5 bg-blue-50 rounded-xl">{q.icon}</span>
              <div>
                <h3 className="font-bold text-blue-900 text-base">{q.label}</h3>
                <p className="text-slate-600 text-xs mt-0.5">{q.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
