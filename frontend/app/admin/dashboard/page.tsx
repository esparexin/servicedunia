'use client';

import Link from 'next/link';
import type { DashboardStatsDto } from '@servicedunia/contracts';
import { adminGetDashboardStats } from '@/lib/api';
import { buildDeskUrl } from '@/lib/desk-url';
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
  totalCustomers: 0,
  totalJobSheets: 0,
  pendingApprovals: 0,
  activeRepairs: 0,
  systemStatus: 'Loading',
};

export default function AdminDashboardPage() {
  const { token } = useAdminAuth();
  const { data: stats, loading, error, reload } = useAsyncResource(
    () => adminGetDashboardStats(token || '').then((res) => res.data),
    INITIAL_STATS,
    [token],
    Boolean(token),
  );

  const statCards = [
    { label: 'Active Job Sheets', value: stats.activeRepairs ?? 0, border: 'border-l-4 border-l-[var(--brand-primary)]' },
    { label: 'Pending Approvals', value: stats.pendingApprovals ?? 0, border: 'border-l-4 border-l-amber-500' },
    { label: 'Total Customers', value: stats.totalCustomers ?? 0, border: 'border-l-4 border-l-[var(--brand-primary)]' },
    { label: 'Total Job Sheets', value: stats.totalJobSheets ?? 0, border: 'border-l-4 border-l-slate-400' },
    { label: 'Total Services', value: stats.totalServices, border: '' },
    { label: 'Total Blogs & Guides', value: stats.totalBlogs, border: '' },
    { label: 'System Status', value: stats.systemStatus, border: 'border-l-4 border-l-[var(--brand-green)]' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">ServiceDunia Admin Overview</h1>
        <p className="text-slate-600 text-sm sm:text-base">Manage customers, devices, Job Sheets, website content, and settings.</p>
      </div>

      {error && <StateBanner tone="error" message={error} onRetry={reload} />}

      {loading ? <StateBanner tone="loading" message="Loading dashboard metrics..." /> : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((c) => (
            <SectionCard key={c.label} className={c.border}>
              <p className="text-slate-600 font-medium text-xs uppercase tracking-wide">{c.label}</p>
              <p className="font-extrabold text-slate-900 text-2xl sm:text-3xl mt-1">{c.value}</p>
            </SectionCard>
          ))}
        </div>
      )}

      <div>
        <h2 className="text-xl font-bold text-slate-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { href: buildDeskUrl('/job-sheets'), label: 'Open Service Desk', desc: 'Create Job Sheets, diagnoses, estimates & links' },
            { href: buildDeskUrl('/customers'), label: 'Desk Customers', desc: 'Search, register, and verify customer contacts' },
            { href: '/admin/services', label: 'Manage Services', desc: 'Add or update service offerings' },
            { href: '/admin/settings', label: 'Site Settings', desc: 'Configure brand logos and site details' },
          ].map((q) => (
            <Link key={q.href} href={q.href} className="bg-white border border-slate-200 rounded-xl p-5 block hover:border-[var(--brand-primary)] transition-colors">
              <h3 className="font-bold text-[var(--brand-primary)] text-base">{q.label}</h3>
              <p className="text-slate-600 text-xs mt-1">{q.desc}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
