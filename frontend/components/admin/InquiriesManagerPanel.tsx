'use client';

import { useState } from 'react';
import { adminDeleteRequest, adminGetRequests, adminUpdateRequestStatus, type ServiceRequest } from '@/lib/api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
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
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [pendingDelete, setPendingDelete] = useState<ServiceRequest | null>(null);
  const { busy, notice, clearNotice, runMutation } = useMutationFeedback();
  const debouncedSearch = useDebouncedValue(searchTerm, 200).toLowerCase();

  const { data, loading, error, reload } = useAsyncResource(
    () => adminGetRequests(token || '', { status: filter, page, limit: 20 }).then((res) => res.data),
    { bookings: [], pagination: { total: 0, page: 1, pages: 1, limit: 20 } },
    [token, filter, page],
    Boolean(token),
  );

  const filteredRows = (data.bookings || []).filter(
    (r) => !debouncedSearch || r.customerName.toLowerCase().includes(debouncedSearch) || r.phone.includes(debouncedSearch),
  );

  const columns: Array<TableColumn<ServiceRequest>> = [
    {
      key: 'customer',
      header: 'Customer & Message',
      render: (r) => (
        <div>
          <p className="font-bold text-blue-900">{r.customerName}</p>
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
        <h1 className="text-2xl font-extrabold text-blue-900">Historical Inquiries</h1>
        <p className="text-slate-600 text-sm">Preserved historical customer inquiry records (Total: {data.pagination.total}).</p>
      </div>

      {error && <StateBanner tone="error" message={error} />}
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}

      <SearchFilterBar
        query={searchTerm}
        onQueryChange={setSearchTerm}
        placeholder="Filter by customer name or phone..."
        searchLabel="Filter historical inquiries"
        filters={STATUS_FILTERS}
        activeFilter={filter}
        onFilterChange={(next) => { setFilter(next); setPage(1); }}
      />

      {loading ? <StateBanner tone="loading" message="Loading historical inquiries..." /> : (
        <DataTable
          caption="Historical inquiries table"
          columns={columns}
          rows={filteredRows}
          rowKey={(r) => r._id}
          emptyMessage="No historical inquiries match this filter."
          pagination={{ page: data.pagination.page, pages: data.pagination.pages, total: data.pagination.total, onPageChange: setPage }}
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
