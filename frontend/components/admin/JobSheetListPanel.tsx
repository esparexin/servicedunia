'use client';

import { useState } from 'react';
import Link from 'next/link';
import { JOB_SHEET_STATUS, PERMISSIONS, type AdminJobSheetDto } from '@servicedunia/contracts';
import { EMPTY_PAGINATION } from '@/lib/api';
import { adminListJobSheets } from '@/lib/operations-api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { usePaginatedQuery } from '@/hooks/usePaginatedQuery';
import { PermissionGate } from '@/components/auth/PermissionGate';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/Card';
import { DataTable, type TableColumn } from '@/components/ui/DataTable';
import { SearchFilterBar, type FilterOption } from '@/components/ui/SearchFilterBar';
import { ADMIN_SORT_OPTIONS } from '@/components/admin/PublicationToolbar';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { JobSheetIntakePanel } from './JobSheetIntakePanel';

const STATUS_FILTERS: FilterOption[] = [
  { label: 'All', value: 'all' },
  { label: 'Received', value: JOB_SHEET_STATUS.RECEIVED },
  { label: 'Diagnosis', value: JOB_SHEET_STATUS.DIAGNOSIS },
  { label: 'Awaiting Approval', value: JOB_SHEET_STATUS.AWAITING_APPROVAL },
  { label: 'Approved', value: JOB_SHEET_STATUS.APPROVED },
  { label: 'In Repair', value: JOB_SHEET_STATUS.IN_REPAIR },
  { label: 'Ready', value: JOB_SHEET_STATUS.READY_FOR_DELIVERY },
  { label: 'Completed', value: JOB_SHEET_STATUS.COMPLETED },
];

export function JobSheetListPanel() {
  const { token, can } = useAdminAuth();
  const canRead = can(PERMISSIONS.DESK_JOBSHEETS_READ);
  const canCreate = can(PERMISSIONS.DESK_JOBSHEETS_CREATE);
  const [showIntake, setShowIntake] = useState(false);
  const [createdInfo, setCreatedInfo] = useState<AdminJobSheetDto | null>(null);
  const pq = usePaginatedQuery({ initialFilters: { status: 'all' } });

  const { data, loading, initialLoading, error, reload } = useAsyncResource(
    (signal) => adminListJobSheets(token || '', { q: pq.debouncedQuery, status: pq.filters.status, page: pq.page, limit: pq.limit, sortBy: pq.sortBy, sortOrder: pq.sortOrder }, '', signal).then((res) => res.data),
    { items: [] as AdminJobSheetDto[], pagination: EMPTY_PAGINATION },
    [token, pq.debouncedQuery, pq.filters.status, pq.page, pq.limit, pq.sortBy, pq.sortOrder],
    Boolean(token) && canRead,
  );
  const rows = data.items;

  const columns: Array<TableColumn<AdminJobSheetDto>> = [
    {
      key: 'ref',
      header: 'Job Sheet',
      render: (j) => (
        <div>
          <p className="font-extrabold text-[var(--brand-primary)]">{j.jobNumber}</p>
          <p className="text-xs text-slate-600">{new Date(j.receivedAt).toLocaleDateString('en-IN')}</p>
        </div>
      ),
    },
    {
      key: 'customer',
      header: 'Customer & Device',
      render: (j) => (
        <div>
          <p className="font-semibold text-slate-900">{j.customer.name} · {j.customer.phone}</p>
          <p className="text-xs text-slate-600">{j.device.brand} {j.device.model || ''} ({j.device.deviceType})</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Lifecycle / Approval',
      render: (j) => (
        <div className="flex flex-wrap gap-1.5">
          <StatusBadge tone="info">{j.lifecycleStatus.replace(/_/g, ' ')}</StatusBadge>
          <StatusBadge tone={j.latestApproval?.status === 'APPROVED' ? 'success' : j.latestApproval?.status === 'REJECTED' ? 'danger' : 'neutral'}>
            {j.latestApproval?.status || 'NOT_REQUESTED'}
          </StatusBadge>
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Manage',
      align: 'right',
      render: (j) => (
        <Link href={`/desk/job-sheets/${j._id}`} className="sd-compact inline-flex items-center min-h-[36px] px-3 py-1.5 rounded-lg bg-[var(--brand-primary-light)] text-[var(--brand-primary)] hover:bg-[#DCEFF7] font-semibold text-xs whitespace-nowrap">
          Open
        </Link>
      ),
    },
  ];

  const hasFilters = Boolean(pq.query || pq.filters.status !== 'all');
  const toggleButton = canCreate
    ? showIntake
      ? <Button size="sm" variant="ghost" onClick={() => setShowIntake(false)}>Back</Button>
      : <Button size="sm" variant="accent" onClick={() => setShowIntake(true)}>+ New Job Sheet</Button>
    : undefined;
  const emptyAction = hasFilters ? (
    <Button variant="secondary" size="sm" onClick={pq.resetAll}>Clear Filters</Button>
  ) : null;

  return (
    <PermissionGate anyOf={[PERMISSIONS.DESK_JOBSHEETS_READ]}>
    <div className="space-y-3">
      <PageHeader
        title={showIntake ? 'New Job Sheet' : 'Job Sheets'}
        action={toggleButton}
      />

      {createdInfo && (
        <StateBanner
          tone="success"
          message={`Created ${createdInfo.jobNumber}. Secure Customer Link: ${createdInfo.customerAccessUrl || ''}`}
          action={<Link href={`/desk/job-sheets/${createdInfo._id}`} className="underline font-bold text-xs">Open Job Sheet</Link>}
          onDismiss={() => setCreatedInfo(null)}
        />
      )}

      {showIntake && canCreate ? (
        <JobSheetIntakePanel onCreated={(created) => { setCreatedInfo(created); setShowIntake(false); reload(); }} />
      ) : (
        <>
          {error && <StateBanner tone="error" message={error} onRetry={reload} />}
          <SearchFilterBar
            query={pq.query} onQueryChange={pq.setQuery} placeholder="Search Job Sheet ref, customer, or issue..."
            searchLabel="Search Job Sheets" filters={STATUS_FILTERS} activeFilter={pq.filters.status}
            onFilterChange={(next) => pq.setFilter('status', next)} sortOptions={ADMIN_SORT_OPTIONS.JOB_SHEET}
            activeSort={pq.sortBy} sortOrder={pq.sortOrder} onSortChange={pq.setSort}
          />
          {initialLoading ? <StateBanner tone="loading" message="Loading Job Sheets..." /> : (
            <DataTable
              caption="Job Sheets list" columns={columns} rows={rows} rowKey={(j) => j._id}
              loading={loading}
              emptyMessage={hasFilters ? 'No Job Sheets match your current search or filter.' : 'No Job Sheets created yet.'}
              emptyAction={emptyAction}
              pagination={{ ...data.pagination, onPageChange: pq.setPage, onLimitChange: pq.setLimit, itemLabel: 'job sheets' }}
            />
          )}
        </>
      )}
    </div>
    </PermissionGate>
  );
}
