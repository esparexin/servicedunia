'use client';

import { useState } from 'react';
import { PUBLICATION_ENTITY_TYPES, type PublicationAuditLogDto, type PublicationEntityType } from '@servicedunia/contracts';
import { adminGetPublicationAudit, EMPTY_PAGINATION } from '@/lib/api';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { usePaginatedQuery } from '@/hooks/usePaginatedQuery';
import { DataTable, type TableColumn } from '@/components/ui/DataTable';
import { FormSelect } from '@/components/ui/FormField';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';

const ENTITY_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
  { value: 'all', label: 'All Content Types' },
  { value: PUBLICATION_ENTITY_TYPES.SERVICE, label: 'Services' },
  { value: PUBLICATION_ENTITY_TYPES.CATEGORY, label: 'Service Categories' },
  { value: PUBLICATION_ENTITY_TYPES.BLOG, label: 'Blogs & Guides' },
  { value: PUBLICATION_ENTITY_TYPES.BRAND, label: 'Brand Registry' },
  { value: PUBLICATION_ENTITY_TYPES.DEVICE_MODEL, label: 'Repair Models' },
  { value: PUBLICATION_ENTITY_TYPES.QUOTE_PRODUCT, label: 'Smart Quote Products' },
  { value: PUBLICATION_ENTITY_TYPES.QUOTE_CATEGORY, label: 'Smart Quote Categories' },
  { value: PUBLICATION_ENTITY_TYPES.QUOTE_COMPATIBILITY_RULE, label: 'Smart Quote Rules' },
];

const COLUMNS: Array<TableColumn<PublicationAuditLogDto>> = [
  {
    key: 'when',
    header: 'Date & Type',
    render: (log) => (
      <div>
        <p className="text-xs font-semibold text-[var(--brand-text)]">{new Date(log.createdAt).toLocaleString('en-IN')}</p>
        <p className="text-[11px] uppercase tracking-wide text-[var(--brand-muted)]">{log.entityType.replaceAll('_', ' ')}</p>
      </div>
    ),
  },
  {
    key: 'item',
    header: 'Record',
    render: (log) => (
      <div className="min-w-0 max-w-md">
        <p className="text-xs font-semibold text-[var(--brand-primary)] truncate">{log.entityTitle || log.entitySlug || log.entityId}</p>
        <p className="text-[11px] text-[var(--brand-muted)]">{log.mode} transition</p>
      </div>
    ),
  },
  { key: 'actor', header: 'Actor', render: (log) => <span className="text-xs text-[var(--brand-text)]">{log.actorEmail || 'Super Admin'}</span> },
  {
    key: 'transition',
    header: 'Status Change',
    align: 'right',
    render: (log) => (
      <div className="inline-flex items-center gap-1.5">
        <StatusBadge tone="neutral">{log.previousStatus}</StatusBadge>
        <span aria-hidden="true">→</span>
        <StatusBadge tone={log.nextStatus === 'PUBLISHED' ? 'success' : log.nextStatus === 'ARCHIVED' ? 'warning' : 'neutral'}>{log.nextStatus}</StatusBadge>
      </div>
    ),
  },
];

/** Inline PublicationAuditLog history tab paired cleanly with Security Audit Logs without duplicating stored events. */
export function PublicationHistoryTab({ token }: { token: string }) {
  const [entityType, setEntityType] = useState<string>('all');
  const pq = usePaginatedQuery({ initialFilters: {}, initialLimit: 25 });

  const { data, loading, initialLoading, error, reload } = useAsyncResource(
    (signal) =>
      adminGetPublicationAudit(
        token,
        { page: pq.page, limit: pq.limit, ...(entityType !== 'all' ? { entityType: entityType as PublicationEntityType } : {}) },
        signal,
      ).then((res) => res.data),
    { items: [] as PublicationAuditLogDto[], pagination: EMPTY_PAGINATION },
    [token, entityType, pq.page, pq.limit],
    Boolean(token),
  );

  return (
    <div className="space-y-3">
      {error && <StateBanner tone="error" message={error} onRetry={reload} />}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[var(--brand-muted)]">Tracks Draft → Published / Archived transitions across Website, Repair Models, and Smart Quote.</p>
        <FormSelect label="Content Type" value={entityType} onChange={(e) => { setEntityType(e.target.value); pq.setPage(1); }}>
          {ENTITY_OPTIONS.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
        </FormSelect>
      </div>
      {initialLoading ? (
        <StateBanner tone="loading" message="Loading publication history..." />
      ) : (
        <DataTable
          caption="Publication history table" columns={COLUMNS} rows={data.items} rowKey={(log) => log._id}
          loading={loading} emptyMessage="No publication status transitions recorded yet."
          pagination={{ ...data.pagination, onPageChange: pq.setPage, onLimitChange: pq.setLimit, itemLabel: 'transitions' }}
        />
      )}
    </div>
  );
}
