'use client';

import { useState } from 'react';
import { APPS, PERMISSIONS, type BusinessAppId } from '@servicedunia/contracts';
import { adminGetRolesMatrix } from '@/lib/rbac-api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { PermissionGate } from '@/components/auth/PermissionGate';
import { PageHeader, SectionCard } from '@/components/ui/Card';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { TabsNav, type TabOption } from '@/components/ui/Tabs';
import { RolePermissionCard } from './RolePermissionCard';

const APP_TABS: ReadonlyArray<TabOption<BusinessAppId | 'all'>> = [
  { id: 'all', label: 'All Applications' },
  { id: APPS.SERVICEDUNIA, label: 'ServiceDunia' },
  { id: APPS.DESK, label: 'ServiceDunia Desk' },
  { id: APPS.QUOTE, label: 'Smart Quote' },
];

export function RolesPermissionsPanel() {
  const { token, can } = useAdminAuth();
  const canRead = can(PERMISSIONS.ADMIN_ROLES_READ);
  const [appFilter, setAppFilter] = useState<BusinessAppId | 'all'>('all');
  const [showCodes, setShowCodes] = useState(false);

  const { data, loading, error, reload } = useAsyncResource(
    (signal) => adminGetRolesMatrix(token || '', signal).then((res) => res.data),
    null,
    [token, canRead],
    Boolean(token && canRead),
  );

  const roles = (data?.roles || []).filter((r) => appFilter === 'all' || r.app === appFilter);

  return (
    <PermissionGate anyOf={[PERMISSIONS.ADMIN_ROLES_READ]} denialMessage="Only administrators with Roles access can view the permission matrix.">
      <div className="space-y-4">
        <PageHeader
          title="Roles & Permissions"
          subtitle="Clear summary of what each staff role can view, edit as Draft, or manage. Assign roles per application under Administration → Users."
          action={(
            <label className="sd-compact inline-flex min-h-[36px] items-center gap-2 rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--brand-text)] cursor-pointer">
              <input type="checkbox" checked={showCodes} onChange={(e) => setShowCodes(e.target.checked)} className="h-4 w-4 accent-[var(--brand-primary)]" />
              <span>Show technical keys</span>
            </label>
          )}
        />

        {error && <StateBanner tone="error" message={error} onRetry={reload} />}

        <SectionCard className="bg-[var(--brand-primary-light)]/40 border-[var(--brand-info-border)] space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[var(--brand-primary)]">Owner Account ({data?.superAdminRole || 'SUPER_ADMIN'})</h2>
              <p className="text-xs text-[var(--brand-muted)] mt-0.5">
                Full authority across all applications and Administration. Only Super Admin can publish/unpublish live content, delete inquiries, reverse payments, refund credit, modify Master Data, run CSV imports/exports, or manage users and settings.
              </p>
            </div>
            <StatusBadge tone="info">{data?.allPermissions.length || 0} Capabilities</StatusBadge>
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-[var(--brand-muted)]">
            <StatusBadge tone="neutral">View Only</StatusBadge><span>Read-only screens</span>
            <StatusBadge tone="warning">Draft Edit</StatusBadge><span>Create/edit Drafts only (cannot go live)</span>
            <StatusBadge tone="info">Manage</StatusBadge><span>Operational updates within assigned app</span>
          </div>
        </SectionCard>

        <TabsNav tabs={APP_TABS} activeId={appFilter} onChange={setAppFilter} ariaLabel="Filter roles by application" idPrefix="roles-app-tab" />

        {loading ? <StateBanner tone="loading" message="Loading roles matrix..." /> : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {roles.map((def) => (
              <RolePermissionCard key={def.role} {...def} showCodes={showCodes} />
            ))}
          </div>
        )}
      </div>
    </PermissionGate>
  );
}
