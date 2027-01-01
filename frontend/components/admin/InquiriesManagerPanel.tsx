'use client';

import { useState } from 'react';
import { adminDeleteRequest, adminGetRequests, adminUpdateRequestStatus, EMPTY_PAGINATION, type ServiceRequest } from '@/lib/api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { usePaginatedQuery } from '@/hooks/usePaginatedQuery';
import { Button } from '@/components/ui/Button';
import { DataTable, type TableColumn } from '@/components/ui/DataTable';
import { ConfirmDialog } from '@/components/ui/ModalDialog';
import { SearchFilterBar, type FilterOption } from '@/components/ui/SearchFilterBar';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge, type BadgeTone } from '@/components/ui/StatusBadge';

const STATUS_FILTERS: FilterOption[] = [
  { label: 'All', value: 'all' },
  { label: 'Pending', value: 'pending' },
  { label: 'Assigned', value: 'assigned' },
  { label: 'In Progress', value: 'in_progress' },
  { label: 'Completed', value: 'completed' },
  { label: 'Cancelled', value: 'cancelled' },
];

const STATUS_TONES: Record<string, BadgeTone> = { pending: 'accent', assigned: 'info', in_progress: 'warning', completed: 'success', cancelled: 'danger' };

export function InquiriesManagerPanel() {
  const { token } = useAdminAuth();
  const [pendingDelete, setPendingDelete] = useState<ServiceRequest | null>(null);
  const { busy, notice, clearNotice, runMutation } = useMutationFeedback();
  const pq = usePaginatedQuery({ initialFilters: { status: 'all' } });

  const { data, loading, error, reload } = useAsyncResource(
    () =>
      adminGetRequests(token || '', {
        status: pq.filters.status,
        q: pq.debouncedQuery,
        page: pq.page,
        limit: pq.limit,
        sortBy: pq.sortBy,
        sortOrder: pq.sortOrder,
      }).then((res) => res.data),
    { bookings: [] as ServiceRequest[], pagination: EMPTY_PAGINATION },
    [token, pq.filters.status, pq.debouncedQuery, pq.page, pq.limit, pq.sortBy, pq.sortOrder],
    Boolean(token),
  );

  const columns: Array<TableColumn<ServiceRequest>> = [
    {
      key: 'customer',
      header: 'Customer & Message',
      render: (r) => (
        <div>
          <p className="font-bold text-[var(--brand-primary)]">{r.customerName}</p>
          <a href={`tel:${r.phone}`} className="text-xs text-slate-600 hover:underline">{r.phone}</a>
          {r.message && <p className="text-xs text-slate-500 mt-1 line-clamp-2">{r.message}</p>}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusBadge tone={STATUS_TONES[r.status] || 'neutral'}>{r.status.replace('_', ' ')}</StatusBadge>,
    },
    { key: 'date', header: 'Created', render: (r) => <span className="text-xs text-slate-600">{new Date(r.createdAt).toLocaleDateString('en-IN')}</span> },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <div className="flex flex-wrap justify-end gap-2">
          <select
            aria-label={`Change status for ${r.customerName}`}
            value={r.status}
            disabled={busy}
            onChange={(e) => runMutation(() => adminUpdateRequestStatus(token || '', r._id, e.target.value), 'Status updated.').then((ok) => ok && reload())}
            className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800"
          >
            {STATUS_FILTERS.filter((s) => s.value !== 'all').map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <Button variant="danger" size="sm" onClick={() => setPendingDelete(r)}>Delete</Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[var(--brand-primary)]">Historical Inquiries</h1>
        <p className="text-[var(--brand-muted)] text-sm">Preserved historical customer inquiry records (Total: {data.pagination.total}).</p>
      </div>

      {error && <StateBanner tone="error" message={error} onRetry={reload} />}
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}

      <SearchFilterBar
        query={pq.query}
        onQueryChange={pq.setQuery}
        placeholder="Search by customer name, phone, or message..."
        searchLabel="Search historical inquiries"
        filters={STATUS_FILTERS}
        activeFilter={pq.filters.status}
        onFilterChange={(next) => pq.setFilter('status', next)}
        sortOptions={[{ label: 'Newest', value: 'createdAt' }, { label: 'Customer', value: 'customerName' }, { label: 'Status', value: 'status' }]}
        activeSort={pq.sortBy}
        sortOrder={pq.sortOrder}
        onSortChange={pq.setSort}
      />

      {loading ? <StateBanner tone="loading" message="Loading historical inquiries..." /> : (
        <DataTable
          caption="Historical inquiries table"
          columns={columns}
          rows={data.bookings || []}
          rowKey={(r) => r._id}
          emptyMessage="No historical inquiries match this filter."
          pagination={{ ...data.pagination, onPageChange: pq.setPage, onLimitChange: pq.setLimit, itemLabel: 'inquiries' }}
        />
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete Inquiry"
        message={`Delete historical inquiry from "${pendingDelete?.customerName || ''}"?`}
        confirmLabel="Delete"
        loading={busy}
        onConfirm={() => {
          if (!pendingDelete || !token) return;
          runMutation(() => adminDeleteRequest(token, pendingDelete._id), 'Inquiry deleted.').then((ok) => {
            if (ok) { setPendingDelete(null); reload(); }
          });
        }}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
