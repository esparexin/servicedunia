'use client';

import Link from 'next/link';
import { PERMISSIONS, type DashboardStatsDto } from '@servicedunia/contracts';
import { adminGetDashboardStats } from '@/lib/api';
import { buildDeskUrl } from '@/lib/desk-url';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { PermissionGate } from '@/components/auth/PermissionGate';
import { PageHeader, SectionCard } from '@/components/ui/Card';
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
  const { token, can } = useAdminAuth();
  const canOverview = can(PERMISSIONS.CMS_OVERVIEW_READ);
  const canDeskOverview = can(PERMISSIONS.DESK_OVERVIEW_READ);
  const { data: stats, loading, error, reload } = useAsyncResource(
    () => adminGetDashboardStats(token || '').then((res) => res.data),
    INITIAL_STATS,
    [token],
    Boolean(token) && canOverview,
  );

  const statCards = [
    ...(canDeskOverview
      ? [
          { label: 'Active Job Sheets', value: stats.activeRepairs ?? 0, border: 'border-l-4 border-l-[var(--brand-primary)]' },
          { label: 'Pending Approvals', value: stats.pendingApprovals ?? 0, border: 'border-l-4 border-l-amber-500' },
          { label: 'Total Customers', value: stats.totalCustomers ?? 0, border: 'border-l-4 border-l-[var(--brand-primary)]' },
          { label: 'Total Job Sheets', value: stats.totalJobSheets ?? 0, border: 'border-l-4 border-l-slate-400' },
        ]
      : []),
    { label: 'Total Services', value: stats.totalServices, border: '' },
    { label: 'Total Blogs & Guides', value: stats.totalBlogs, border: '' },
    { label: 'Pending Inquiries', value: stats.pendingInquiries, border: '' },
    { label: 'System Status', value: stats.systemStatus, border: 'border-l-4 border-l-[var(--brand-green)]' },
  ];

  const quickLinks = [
    can(PERMISSIONS.CMS_SERVICES_READ) && { href: '/admin/services', label: 'Services', desc: 'Repair catalogue & SEO metadata' },
    can(PERMISSIONS.CMS_BLOGS_READ) && { href: '/admin/blogs', label: 'Blogs & Guides', desc: 'Knowledge base & articles' },
    can(PERMISSIONS.CMS_INQUIRIES_READ) && { href: '/admin/inquiries', label: 'Inquiries', desc: 'Historical customer requests' },
    can(PERMISSIONS.DESK_JOBSHEETS_READ) && { href: buildDeskUrl('/job-sheets'), label: 'Service Desk', desc: 'Job sheets, customers & approvals' },
    can(PERMISSIONS.QUOTE_QUOTATIONS_READ) && { href: '/admin/quotations', label: 'Smart Quote', desc: 'Product catalogue & estimates' },
    can(PERMISSIONS.ADMIN_SETTINGS_READ) && { href: '/admin/settings', label: 'Settings', desc: 'Business, coverage & SEO settings' },
  ].filter((item): item is { href: string; label: string; desc: string } => Boolean(item));

  return (
    <PermissionGate anyOf={[PERMISSIONS.CMS_OVERVIEW_READ]} denialMessage="You do not have permission to view ServiceDunia Overview.">
      <div className="space-y-5">
        <PageHeader title="ServiceDunia Overview" />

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

        {quickLinks.length > 0 && (
          <div>
            <h2 className="text-sm font-bold text-[var(--brand-muted)] uppercase tracking-wide mb-2.5">Quick Links</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {quickLinks.map((q) => (
                <Link key={q.href} href={q.href} className="bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-xl p-3.5 block hover:border-[var(--brand-primary)] transition-colors">
                  <h3 className="font-bold text-[var(--brand-primary)] text-sm">{q.label}</h3>
                  <p className="text-[var(--brand-muted)] text-xs mt-0.5">{q.desc}</p>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </PermissionGate>
  );
}
