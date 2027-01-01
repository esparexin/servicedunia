'use client';

import Link from 'next/link';
import type { DashboardStatsDto } from '@servicedunia/contracts';
import { adminGetDashboardStats } from '@/lib/api';
import { buildDeskUrl } from '@/lib/desk-url';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { PageHeader, SectionCard } from '@/components/ui/Card';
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
    <div className="space-y-5">
      <PageHeader title="Admin Overview" />

      {error && <StateBanner tone="error" message={error} onRetry={reload} />}

      {loading ? <StateBanner tone="loading" message="Loading dashboard metrics..." /> : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {statCards.map((c) => (
            <SectionCard key={c.label} className={c.border}>
              <p className="text-[var(--brand-muted)] font-semibold text-xs">{c.label}</p>
              <p className="font-extrabold text-[var(--brand-text)] text-xl sm:text-2xl mt-0.5">{c.value}</p>
            </SectionCard>
          ))}
        </div>
      )}

      <div>
        <h2 className="text-sm font-bold text-[var(--brand-muted)] uppercase tracking-wide mb-2.5">Quick Links</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { href: buildDeskUrl('/job-sheets'), label: 'Service Desk', desc: 'Job Sheets, estimates & approvals' },
            { href: buildDeskUrl('/customers'), label: 'Desk Customers', desc: 'Customer directory' },
            { href: '/admin/services', label: 'Services', desc: 'Catalogue & pricing' },
            { href: '/admin/settings', label: 'Site Settings', desc: 'Brand logos & shop details' },
          ].map((q) => (
            <Link key={q.href} href={q.href} className="bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-xl p-3.5 block hover:border-[var(--brand-primary)] transition-colors">
              <h3 className="font-bold text-[var(--brand-primary)] text-sm">{q.label}</h3>
              <p className="text-[var(--brand-muted)] text-xs mt-0.5">{q.desc}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
