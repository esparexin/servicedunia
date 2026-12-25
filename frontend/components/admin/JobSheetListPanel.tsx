'use client';

import { useState } from 'react';
import Link from 'next/link';
import { JOB_SHEET_STATUS, type AdminJobSheetDto } from '@servicedunia/contracts';
import { EMPTY_PAGINATION } from '@/lib/api';
import { adminListJobSheets } from '@/lib/operations-api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { usePaginatedQuery } from '@/hooks/usePaginatedQuery';
import { Button } from '@/components/ui/Button';
import { DataTable, type TableColumn } from '@/components/ui/DataTable';
import { SearchFilterBar, type FilterOption } from '@/components/ui/SearchFilterBar';
import { ADMIN_SORT_OPTIONS } from '@/components/admin/PublicationToolbar';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { StickyActionBar } from '@/components/desk/StickyActionBar';
import { JobSheetIntakePanel } from './JobSheetIntakePanel';

const STATUS_FILTERS: FilterOption[] = [
  { label: 'All', value: 'all' },
  { label: 'Received', value: JOB_SHEET_STATUS.RECEIVED },
  { label: 'Awaiting Approval', value: JOB_SHEET_STATUS.AWAITING_APPROVAL },
  { label: 'Approved', value: JOB_SHEET_STATUS.APPROVED },
  { label: 'In Repair', value: JOB_SHEET_STATUS.IN_REPAIR },
  { label: 'Completed', value: JOB_SHEET_STATUS.COMPLETED },
];

export function JobSheetListPanel() {
  const { token } = useAdminAuth();
  const [showIntake, setShowIntake] = useState(false);
  const [createdInfo, setCreatedInfo] = useState<AdminJobSheetDto | null>(null);
  const pq = usePaginatedQuery({ initialFilters: { status: 'all' } });

  const { data, loading, error, reload } = useAsyncResource(
    () => adminListJobSheets(token || '', { q: pq.debouncedQuery, status: pq.filters.status, page: pq.page, limit: pq.limit, sortBy: pq.sortBy, sortOrder: pq.sortOrder }).then((res) => res.data),
    { items: [] as AdminJobSheetDto[], pagination: EMPTY_PAGINATION },
    [token, pq.debouncedQuery, pq.filters.status, pq.page, pq.limit, pq.sortBy, pq.sortOrder],
    Boolean(token),
  );
  const rows = data.items;

  const columns: Array<TableColumn<AdminJobSheetDto>> = [
    {
      key: 'ref',
      header: 'Job Sheet',
      render: (j) => (
        <div>
          <p className="font-extrabold text-blue-900">{j.jobNumber}</p>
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
        <Link href={`/desk/job-sheets/${j._id}`} className="inline-flex items-center px-3 py-1.5 rounded-lg bg-blue-50 text-blue-900 hover:bg-blue-100 font-bold text-xs">
          Open →
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-blue-900">Job Sheets</h1>
        <p className="text-slate-600 text-sm">Intake devices, manage diagnosis/estimates, track customer approval &amp; repair progress.</p>
      </div>

      {createdInfo && (
        <StateBanner
          tone="success"
          message={`Created ${createdInfo.jobNumber}. Secure Customer Link: ${createdInfo.customerAccessUrl || ''}`}
          action={
            <Link href={`/desk/job-sheets/${createdInfo._id}`} className="underline font-bold text-xs">
              Open Job Sheet
            </Link>
          }
          onDismiss={() => setCreatedInfo(null)}
        />
      )}

      {showIntake && (
        <JobSheetIntakePanel
          onCreated={(created) => {
            setCreatedInfo(created);
            setShowIntake(false);
            reload();
          }}
        />
      )}

      {error && <StateBanner tone="error" message={error} onRetry={reload} />}
      <SearchFilterBar
        query={pq.query} onQueryChange={pq.setQuery} placeholder="Search Job Sheet ref, customer, or issue..."
        searchLabel="Search Job Sheets" filters={STATUS_FILTERS} activeFilter={pq.filters.status}
        onFilterChange={(next) => pq.setFilter('status', next)} sortOptions={ADMIN_SORT_OPTIONS.JOB_SHEET}
        activeSort={pq.sortBy} sortOrder={pq.sortOrder} onSortChange={pq.setSort}
      />
      {loading ? <StateBanner tone="loading" message="Loading Job Sheets..." /> : (
        <DataTable
          caption="Job Sheets list" columns={columns} rows={rows} rowKey={(j) => j._id}
          emptyMessage="No Job Sheets match your filters."
          pagination={{ ...data.pagination, onPageChange: pq.setPage, onLimitChange: pq.setLimit, itemLabel: 'job sheets' }}
        />
      )}

      <StickyActionBar>
        <Button variant={showIntake ? 'ghost' : 'accent'} onClick={() => setShowIntake((v) => !v)}>
          {showIntake ? 'Close Intake' : '+ New Job Sheet'}
        </Button>
      </StickyActionBar>
    </div>
  );
}
