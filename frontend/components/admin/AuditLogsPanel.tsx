'use client';

import { useState } from 'react';
import {
  APP_DISPLAY_NAMES, APPS, AUDIT_OUTCOMES, AUDIT_OUTCOME_LABELS, getAuditActionLabel, PERMISSIONS,
  type AppId, type AuditLogDto, type AuditOutcome,
} from '@servicedunia/contracts';
import { EMPTY_PAGINATION } from '@/lib/api';
import { adminGetAuditLogs } from '@/lib/rbac-api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { usePaginatedQuery } from '@/hooks/usePaginatedQuery';
import { PermissionGate } from '@/components/auth/PermissionGate';
import { PageHeader } from '@/components/ui/Card';
import { DataTable, type TableColumn } from '@/components/ui/DataTable';
import { FormSelect } from '@/components/ui/FormField';
import { SearchFilterBar, type FilterOption } from '@/components/ui/SearchFilterBar';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { TabsNav } from '@/components/ui/Tabs';
import { PublicationHistoryTab } from './PublicationHistoryTab';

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
  { value: AUDIT_OUTCOMES.DENIED, label: 'Blocked' },
  { value: AUDIT_OUTCOMES.FAILURE, label: 'Failed' },
];

export function AuditLogsPanel() {
  const { token, can } = useAdminAuth();
  const canRead = can(PERMISSIONS.ADMIN_AUDIT_READ);
  const [tab, setTab] = useState<'security' | 'publication'>('security');
  const [appFilter, setAppFilter] = useState<string>('all');
  const [showCodes, setShowCodes] = useState(false);
  const pq = usePaginatedQuery({ initialFilters: { outcome: 'all' }, initialLimit: 25 });

  const { data, loading, initialLoading, error, reload } = useAsyncResource(
    (signal) =>
      adminGetAuditLogs(
        token || '',
        {
          page: pq.page, limit: pq.limit, q: pq.debouncedQuery || undefined,
          app: appFilter === 'all' ? undefined : (appFilter as AppId),
          outcome: pq.filters.outcome === 'all' ? undefined : (pq.filters.outcome as AuditOutcome),
        },
        signal,
      ).then((res) => res.data),
    { items: [] as AuditLogDto[], pagination: EMPTY_PAGINATION },
    [token, canRead, pq.page, pq.limit, pq.debouncedQuery, pq.filters.outcome, appFilter],
    Boolean(token && canRead && tab === 'security'),
  );

  const columns: Array<TableColumn<AuditLogDto>> = [
    {
      key: 'when', header: 'Date & App',
      render: (log) => (
        <div>
          <p className="text-xs font-semibold text-[var(--brand-text)]">{new Date(log.createdAt).toLocaleString('en-IN')}</p>
          <p className="text-[11px] font-medium text-[var(--brand-muted)]">{APP_DISPLAY_NAMES[log.app] || log.app}</p>
        </div>
      ),
    },
    {
      key: 'actor', header: 'Actor',
      render: (log) => (
        <div>
          <p className="text-xs font-semibold text-[var(--brand-text)]">{log.actorEmail}</p>
          {log.actorRole && <p className="text-[11px] text-[var(--brand-muted)]">{log.actorRole.replace('_', ' ')}</p>}
        </div>
      ),
    },
    {
      key: 'event', header: 'Event & Details',
      render: (log) => (
        <div className="min-w-0 max-w-md">
          <p className="text-xs font-bold text-[var(--brand-primary)]">
            {getAuditActionLabel(log.action)}
            {showCodes && <span className="ml-1.5 font-mono text-[11px] font-normal text-[var(--brand-muted)]">({log.action})</span>}
          </p>
          <p className="text-xs text-[var(--brand-muted)] break-words">{log.summary}</p>
        </div>
      ),
    },
    {
      key: 'outcome', header: 'Outcome', align: 'right',
      render: (log) => (
        <StatusBadge tone={log.outcome === AUDIT_OUTCOMES.SUCCESS ? 'success' : log.outcome === AUDIT_OUTCOMES.DENIED ? 'warning' : 'danger'}>
          {AUDIT_OUTCOME_LABELS[log.outcome] || log.outcome}
        </StatusBadge>
      ),
    },
  ];

  return (
    <PermissionGate anyOf={[PERMISSIONS.ADMIN_AUDIT_READ]} denialMessage="Only administrators with Audit Log access can view activity logs.">
      <div className="space-y-4">
        <PageHeader
          title="Audit Logs"
          subtitle="Clear, redacted trail of security checks, staff role updates, financial reversals, imports, and content publication."
          action={tab === 'security' ? (
            <label className="sd-compact inline-flex min-h-[36px] items-center gap-2 rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--brand-text)] cursor-pointer">
              <input type="checkbox" checked={showCodes} onChange={(e) => setShowCodes(e.target.checked)} className="h-4 w-4 accent-[var(--brand-primary)]" />
              <span>Show technical keys</span>
            </label>
          ) : undefined}
        />

        <TabsNav activeId={tab} onChange={setTab} ariaLabel="Audit log categories" idPrefix="audit-tab" tabs={[{ id: 'security', label: 'Security & Action Logs' }, { id: 'publication', label: 'Publication History' }]} />

        {tab === 'security' ? (
          <>
            {error && <StateBanner tone="error" message={error} onRetry={reload} />}
            <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-3 items-end">
              <SearchFilterBar
                query={pq.query} onQueryChange={pq.setQuery} placeholder="Search actor email, event, or summary..."
                searchLabel="Search audit logs" filterVariant="select" filters={OUTCOME_FILTERS}
                activeFilter={pq.filters.outcome} onFilterChange={(v) => pq.setFilter('outcome', v)}
              />
              <FormSelect label="Application" value={appFilter} onChange={(e) => { setAppFilter(e.target.value); pq.setPage(1); }}>
                {APP_OPTIONS.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
              </FormSelect>
            </div>
            {initialLoading ? <StateBanner tone="loading" message="Loading audit logs..." /> : (
              <DataTable
                caption="Security and sensitive action audit logs" columns={columns} rows={data.items} rowKey={(log) => log.id} loading={loading}
                emptyMessage="No security or sensitive action logs recorded for this filter yet. Events appear automatically when staff accounts, settings, reversals, imports, or blocked requests occur."
                pagination={{ ...data.pagination, onPageChange: pq.setPage, onLimitChange: pq.setLimit, itemLabel: 'events' }}
              />
            )}
          </>
        ) : token ? <PublicationHistoryTab token={token} /> : null}
      </div>
    </PermissionGate>
  );
}
