'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  PERMISSIONS,
  QUOTE_STATUS,
  formatInrFromPaise,
  type AdminQuotationDetail,
  type QuotationMetricsResponse,
} from '@servicedunia/contracts';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { fetchAdminQuotations, fetchQuotationMetrics } from '@/lib/quote-admin-api';
import { PermissionGate } from '@/components/auth/PermissionGate';
import { PageHeader } from '@/components/ui/Card';
import { DataTable, type TableColumn } from '@/components/ui/DataTable';
import { EyeIcon } from '@/components/ui/Icons';
import { SearchFilterBar } from '@/components/ui/SearchFilterBar';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';

const PAGE_SIZE = 20;

export function AdminQuotationsPanel() {
  const { token, can } = useAdminAuth();
  const canRead = can(PERMISSIONS.QUOTE_QUOTATIONS_READ);
  const canMetrics = can(PERMISSIONS.QUOTE_QUOTATIONS_METRICS);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<AdminQuotationDetail[]>([]);
  const [total, setTotal] = useState(0);
  const [metrics, setMetrics] = useState<QuotationMetricsResponse | null>(null);
  const [error, setError] = useState('');
  const [reloadNonce, setReloadNonce] = useState(0);
  const [settledKey, setSettledKey] = useState('');

  const reqKey = `${token || ''}|${debouncedSearch}|${statusFilter}|${page}|${reloadNonce}`;

  useEffect(() => {
    if (!token || !canRead) return;
    const controller = new AbortController();
    Promise.all([
      fetchAdminQuotations(
        token,
        { limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE, q: debouncedSearch || undefined, status: statusFilter || undefined },
        controller.signal,
      ),
      canMetrics ? fetchQuotationMetrics(token, controller.signal) : Promise.resolve(null),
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
  }, [token, canRead, canMetrics, debouncedSearch, statusFilter, page, reqKey]);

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
        <Link
          href={`/admin/quotations/${r.id}`}
          aria-label={`View quotation ${r.referenceNumber}`}
          className={[
            'sd-compact inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border',
            'border-[var(--brand-border)] bg-[var(--brand-surface-subtle)] text-[var(--brand-text)]',
            'hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]',
          ].join(' ')}
        >
          <EyeIcon className="w-4 h-4 shrink-0" />
        </Link>
      ),
    },
  ];

  const statusOptions = [
    { label: 'All', value: '' },
    ...Object.values(QUOTE_STATUS).map((s) => ({ label: s.toUpperCase(), value: s })),
  ];

  return (
    <PermissionGate anyOf={[PERMISSIONS.QUOTE_QUOTATIONS_READ]}>
    <div className="space-y-4">
      <PageHeader title="Quotations" />
      {canMetrics && metrics && (
        <dl className="grid grid-cols-3 gap-2 border-y border-[var(--brand-border)] py-2.5 text-xs">
          <div><dt className="text-[var(--brand-muted)]">Requests</dt><dd className="text-sm font-bold text-[var(--brand-text)] tabular-nums">{metrics.totalRequestsReceived}</dd></div>
          <div><dt className="text-[var(--brand-muted)]">Issued</dt><dd className="text-sm font-bold text-[var(--brand-primary)] tabular-nums">{metrics.totalQuotationsGenerated}</dd></div>
          <div><dt className="text-[var(--brand-muted)]">Total Value</dt><dd className="text-sm font-bold text-[var(--brand-success)] tabular-nums">{formatInrFromPaise(metrics.totalQuotationValuePaise)}</dd></div>
        </dl>
      )}
      {error && <StateBanner tone="error" message={error} onRetry={() => setReloadNonce((n) => n + 1)} />}
      <SearchFilterBar
        query={search} onQueryChange={(v) => { setSearch(v); setPage(1); }} searchLabel="Search quotations"
        placeholder="Search reference, customer name, or phone..." collapsibleSearch filterVariant="select"
        filters={statusOptions} activeFilter={statusFilter} onFilterChange={(v) => { setStatusFilter(v); setPage(1); }}
      />
      <DataTable
        caption="Admin quotation requests" columns={columns} rows={rows} rowKey={(r) => r.id} loading={settledKey !== reqKey}
        pagination={{ page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)), limit: PAGE_SIZE, total, itemLabel: 'quotations', onPageChange: setPage }}
      />
    </div>
    </PermissionGate>
  );
}
