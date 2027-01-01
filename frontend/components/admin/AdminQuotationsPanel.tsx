'use client';

import { useEffect, useState } from 'react';
import {
  QUOTE_STATUS,
  formatInrFromPaise,
  type AdminQuotationDetail,
  type QuotationMetricsResponse,
} from '@servicedunia/contracts';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { fetchAdminQuotationById, fetchAdminQuotations, fetchQuotationMetrics } from '@/lib/quote-admin-api';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/Card';
import { DataTable, type TableColumn } from '@/components/ui/DataTable';
import { SearchFilterBar } from '@/components/ui/SearchFilterBar';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { AdminQuotationDetailModal } from './AdminQuotationDetailModal';

const PAGE_SIZE = 20;

export function AdminQuotationsPanel() {
  const { token } = useAdminAuth();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 350);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<AdminQuotationDetail[]>([]);
  const [total, setTotal] = useState(0);
  const [metrics, setMetrics] = useState<QuotationMetricsResponse | null>(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<AdminQuotationDetail | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [settledKey, setSettledKey] = useState('');

  const reqKey = `${token || ''}|${debouncedSearch}|${statusFilter}|${page}|${reloadNonce}`;

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    Promise.all([
      fetchAdminQuotations(
        token,
        { limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE, q: debouncedSearch || undefined, status: statusFilter || undefined },
        controller.signal,
      ),
      fetchQuotationMetrics(token, controller.signal),
    ])
      .then(([listRes, metricsRes]) => {
        if (controller.signal.aborted) return;
        setRows(listRes.items);
        setTotal(listRes.total);
        setMetrics(metricsRes);
        setError('');
        setSettledKey(reqKey);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : 'Unable to load quotations.');
        setSettledKey(reqKey);
      });
    return () => controller.abort();
  }, [token, debouncedSearch, statusFilter, page, reqKey]);

  const columns: Array<TableColumn<AdminQuotationDetail>> = [
    {
      key: 'ref',
      header: 'Reference',
      render: (r) => (
        <div>
          <span className="font-bold text-[var(--brand-text)]">{r.referenceNumber}</span>
          <div className="text-[11px] text-[var(--brand-muted)]">{new Date(r.createdAt).toLocaleDateString('en-IN')}</div>
        </div>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (r) => (
        <div>
          <div className="font-semibold text-[var(--brand-text)]">{r.customerName}</div>
          <div className="text-[11px] text-[var(--brand-muted)]">{r.customerPhone || r.customerEmail || 'Guest'}</div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <StatusBadge tone={r.status === QUOTE_STATUS.REJECTED ? 'danger' : r.status === QUOTE_STATUS.ISSUED || r.status === QUOTE_STATUS.DELIVERED ? 'success' : 'warning'}>
          {r.status}
        </StatusBadge>
      ),
    },
    { key: 'total', header: 'Total', align: 'right', render: (r) => <span className="font-semibold tabular-nums">{formatInrFromPaise(r.grandTotalPaise)}</span> },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <Button size="sm" variant="secondary" onClick={() => token && fetchAdminQuotationById(token, r.id).then(setSelected).catch(() => setSelected(r))}>
          Manage
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Quotations" subtitle="Review guest enquiries, resolve pending item prices, and issue PDF quotations." />
      {metrics && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-white border border-[var(--brand-border)] rounded-xl p-3">
          <div><span className="text-[var(--brand-muted)]">Requests Received</span><div className="text-base font-bold text-[var(--brand-text)]">{metrics.totalRequestsReceived}</div></div>
          <div><span className="text-[var(--brand-muted)]">Quotations Issued</span><div className="text-base font-bold text-[var(--brand-primary)]">{metrics.totalQuotationsGenerated}</div></div>
          <div><span className="text-[var(--brand-muted)]">Issued Value</span><div className="text-base font-bold text-[var(--brand-success)]">{formatInrFromPaise(metrics.totalQuotationValuePaise)}</div></div>
        </div>
      )}
      {error && <StateBanner tone="error" message={error} onRetry={() => setReloadNonce((n) => n + 1)} />}
      <SearchFilterBar
        query={search}
        onQueryChange={(v) => { setSearch(v); setPage(1); }}
        placeholder="Search reference, customer name, or phone..."
        filters={Object.values(QUOTE_STATUS).map((s) => ({ label: s.toUpperCase(), value: s }))}
        activeFilter={statusFilter}
        onFilterChange={(v) => { setStatusFilter(v); setPage(1); }}
      />
      <DataTable
        caption="Admin quotation requests"
        columns={columns}
        rows={rows}
        rowKey={(r) => r.id}
        loading={settledKey !== reqKey}
        pagination={{ page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)), limit: PAGE_SIZE, total, itemLabel: 'quotations', onPageChange: setPage }}
      />
      <AdminQuotationDetailModal
        token={token || ''}
        quotation={selected}
        onClose={() => setSelected(null)}
        onUpdated={(next) => { setSelected(next); setReloadNonce((n) => n + 1); }}
      />
    </div>
  );
}
