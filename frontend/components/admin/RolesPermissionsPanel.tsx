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

const APP_TABS: ReadonlyArray<TabOption<BusinessAppId | 'all'>> = [
  { id: 'all', label: 'All Applications' },
  { id: APPS.SERVICEDUNIA, label: 'ServiceDunia' },
  { id: APPS.DESK, label: 'ServiceDunia Desk' },
  { id: APPS.QUOTE, label: 'Smart Quote' },
];

const APP_LABELS: Record<string, string> = {
  [APPS.SERVICEDUNIA]: 'ServiceDunia',
  [APPS.DESK]: 'ServiceDunia Desk',
  [APPS.QUOTE]: 'Smart Quote',
};

export function RolesPermissionsPanel() {
  const { token, can } = useAdminAuth();
  const canRead = can(PERMISSIONS.ADMIN_ROLES_READ);
  const [appFilter, setAppFilter] = useState<BusinessAppId | 'all'>('all');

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
          subtitle="Fixed application-scoped roles enforced by the backend and shared contracts. Assign multiple roles per user under Administration → Users."
        />

        {error && <StateBanner tone="error" message={error} onRetry={reload} />}

        <SectionCard className="bg-[var(--brand-primary-light)]/40 border-[var(--brand-info-border)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[var(--brand-primary)]">Owner Account ({data?.superAdminRole || 'SUPER_ADMIN'})</h2>
              <p className="text-xs text-[var(--brand-muted)] mt-0.5">
                Full authority across all applications, Administration, publication/unpublishing, financial reversals, refunds, master data, and CSV imports/exports.
              </p>
            </div>
            <StatusBadge tone="info">{data?.allPermissions.length || 0} Permissions</StatusBadge>
          </div>
        </SectionCard>

        <TabsNav
          tabs={APP_TABS}
          activeId={appFilter}
          onChange={setAppFilter}
          ariaLabel="Filter roles by application"
          idPrefix="roles-app-tab"
        />

        {loading ? (
          <StateBanner tone="loading" message="Loading roles matrix..." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {roles.map((def) => (
              <SectionCard key={def.role} className="space-y-2.5 flex flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--brand-text)]">{def.label}</h3>
                    <p className="text-[11px] font-mono text-[var(--brand-muted)]">{def.role}</p>
                  </div>
                  <StatusBadge tone="accent">{APP_LABELS[def.app] || def.app}</StatusBadge>
                </div>
                <p className="text-xs text-[var(--brand-muted)]">{def.description}</p>
                <div className="pt-2 border-t border-[var(--brand-border-subtle)] flex flex-wrap gap-1.5">
                  {def.permissions.map((perm) => (
                    <span
                      key={perm}
                      className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-mono bg-[var(--brand-surface-subtle)] border border-[var(--brand-border)] text-[var(--brand-text)]"
                    >
                      {perm}
                    </span>
                  ))}
                </div>
              </SectionCard>
            ))}
          </div>
        )}
      </div>
    </PermissionGate>
  );
}
