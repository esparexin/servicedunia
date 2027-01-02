'use client';

import { useState } from 'react';
import { APPS, AUDIT_OUTCOMES, PERMISSIONS, type AppId, type AuditLogDto, type AuditOutcome } from '@servicedunia/contracts';
import { EMPTY_PAGINATION } from '@/lib/api';
import { adminGetAuditLogs } from '@/lib/rbac-api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { usePaginatedQuery } from '@/hooks/usePaginatedQuery';
import { PermissionGate } from '@/components/auth/PermissionGate';
import { PublicationAuditModal } from '@/components/admin/PublicationAuditModal';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/Card';
import { DataTable, type TableColumn } from '@/components/ui/DataTable';
import { FormSelect } from '@/components/ui/FormField';
import { HistoryIcon } from '@/components/ui/Icons';
import { SearchFilterBar, type FilterOption } from '@/components/ui/SearchFilterBar';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';

const APP_OPTIONS = [
  { value: 'all', label: 'All Apps' },
  { value: APPS.SERVICEDUNIA, label: 'ServiceDunia' },
  { value: APPS.DESK, label: 'ServiceDunia Desk' },
  { value: APPS.QUOTE, label: 'Smart Quote' },
  { value: APPS.ADMIN, label: 'Administration' },
] as const;

const OUTCOME_FILTERS: FilterOption[] = [
  { value: 'all', label: 'All Outcomes' },
  { value: AUDIT_OUTCOMES.SUCCESS, label: 'Success' },
  { value: AUDIT_OUTCOMES.DENIED, label: 'Denied' },
  { value: AUDIT_OUTCOMES.FAILURE, label: 'Failure' },
];

const COLUMNS: Array<TableColumn<AuditLogDto>> = [
  {
    key: 'when',
    header: 'Timestamp & App',
    render: (log) => (
      <div>
        <p className="text-xs font-semibold text-[var(--brand-text)]">{new Date(log.createdAt).toLocaleString('en-IN')}</p>
        <p className="text-[11px] uppercase tracking-wide text-[var(--brand-muted)]">{log.app}</p>
      </div>
    ),
  },
  {
    key: 'actor',
    header: 'Actor',
    render: (log) => (
      <div>
        <p className="text-xs font-semibold text-[var(--brand-text)]">{log.actorEmail}</p>
        {log.actorRole && <p className="text-[11px] text-[var(--brand-muted)]">{log.actorRole}</p>}
      </div>
    ),
  },
  {
    key: 'event',
    header: 'Action & Summary',
    render: (log) => (
      <div className="min-w-0 max-w-md">
        <p className="text-xs font-mono font-bold text-[var(--brand-primary)]">{log.action}</p>
        <p className="text-xs text-[var(--brand-muted)] break-words">{log.summary}</p>
      </div>
    ),
  },
  {
    key: 'outcome',
    header: 'Outcome',
    align: 'right',
    render: (log) => (
      <StatusBadge tone={log.outcome === AUDIT_OUTCOMES.SUCCESS ? 'success' : log.outcome === AUDIT_OUTCOMES.DENIED ? 'warning' : 'danger'}>
        {log.outcome}
      </StatusBadge>
    ),
  },
];

export function AuditLogsPanel() {
  const { token, can } = useAdminAuth();
  const canRead = can(PERMISSIONS.ADMIN_AUDIT_READ);
  const [appFilter, setAppFilter] = useState<string>('all');
  const [pubAuditOpen, setPubAuditOpen] = useState(false);
  const pq = usePaginatedQuery({ initialFilters: { outcome: 'all' }, initialLimit: 25 });

  const { data, loading, initialLoading, error, reload } = useAsyncResource(
    (signal) =>
      adminGetAuditLogs(
        token || '',
        {
          page: pq.page,
          limit: pq.limit,
          q: pq.debouncedQuery || undefined,
          app: appFilter === 'all' ? undefined : (appFilter as AppId),
          outcome: pq.filters.outcome === 'all' ? undefined : (pq.filters.outcome as AuditOutcome),
        },
        signal,
      ).then((res) => res.data),
    { items: [] as AuditLogDto[], pagination: EMPTY_PAGINATION },
    [token, canRead, pq.page, pq.limit, pq.debouncedQuery, pq.filters.outcome, appFilter],
    Boolean(token && canRead),
  );

  return (
    <PermissionGate anyOf={[PERMISSIONS.ADMIN_AUDIT_READ]} denialMessage="Only administrators with Audit Log access can view security and action logs.">
      <div className="space-y-4">
        <PageHeader
          title="Audit Logs"
          subtitle="Centralized redacted audit trail of RBAC changes, denied requests, reversals, imports, and publication actions."
          action={<Button size="sm" variant="ghost" icon={<HistoryIcon />} onClick={() => setPubAuditOpen(true)}>Publication History</Button>}
        />
        {error && <StateBanner tone="error" message={error} onRetry={reload} />}
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-3 items-end">
          <SearchFilterBar
            query={pq.query} onQueryChange={pq.setQuery} placeholder="Search actor email, action, or summary..."
            searchLabel="Search audit logs" filterVariant="select" filters={OUTCOME_FILTERS}
            activeFilter={pq.filters.outcome} onFilterChange={(v) => pq.setFilter('outcome', v)}
          />
          <FormSelect label="Application" value={appFilter} onChange={(e) => { setAppFilter(e.target.value); pq.setPage(1); }}>
            {APP_OPTIONS.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
          </FormSelect>
        </div>
        {initialLoading ? <StateBanner tone="loading" message="Loading audit logs..." /> : (
          <DataTable
            caption="Security and sensitive action audit logs" columns={COLUMNS} rows={data.items} rowKey={(log) => log.id}
            loading={loading} emptyMessage="No audit events match your current filters."
            pagination={{ ...data.pagination, onPageChange: pq.setPage, onLimitChange: pq.setLimit, itemLabel: 'events' }}
          />
        )}
        {token && <PublicationAuditModal open={pubAuditOpen} onClose={() => setPubAuditOpen(false)} token={token} />}
      </div>
    </PermissionGate>
  );
}
