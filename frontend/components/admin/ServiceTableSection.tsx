'use client';

import type { ContentStatus, PaginationMeta, ServiceDto } from '@servicedunia/contracts';
import { Button } from '@/components/ui/Button';
import { DataTable, type TableColumn } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function ServiceTableSection({
  services,
  pagination,
  loading = false,
  isSuperAdmin,
  canWrite = true,
  isSelected,
  onToggleSelect,
  onPageChange,
  onLimitChange,
  onToggleStatus,
  onTogglePopular,
  onEdit,
  onDelete,
}: {
  services: ServiceDto[];
  pagination: PaginationMeta;
  loading?: boolean;
  isSuperAdmin: boolean;
  canWrite?: boolean;
  isSelected: (id: string) => boolean;
  onToggleSelect: (id: string) => void;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  onToggleStatus: (service: ServiceDto, next: ContentStatus) => void;
  onTogglePopular: (service: ServiceDto) => void;
  onEdit: (service: ServiceDto, status: ContentStatus) => void;
  onDelete: (service: ServiceDto) => void;
}) {
  const columns: Array<TableColumn<ServiceDto>> = [
    ...(isSuperAdmin
      ? [
          {
            key: 'select',
            header: 'Select',
            render: (s: ServiceDto) => (
              <input type="checkbox" className="w-4 h-4 accent-[var(--brand-primary)] cursor-pointer" aria-label={`Select ${s.title}`} checked={isSelected(s._id)} onChange={() => onToggleSelect(s._id)} />
            ),
          },
        ]
      : []),
    {
      key: 'title',
      header: 'Service Details',
      render: (s) => {
        const cat = typeof s.category === 'object' ? s.category : null;
        return <div><p className="font-bold text-[var(--brand-primary)]">{s.title}</p><p className="text-xs text-[var(--brand-muted)]">{cat?.name || 'Uncategorized'}</p></div>;
      },
    },
    {
      key: 'flags',
      header: 'Status & Visibility',
      render: (s) => {
        const status: ContentStatus = s.status || (s.isArchived ? 'ARCHIVED' : s.isActive === false ? 'DRAFT' : 'PUBLISHED');
        return (
          <div className="flex flex-wrap gap-1.5">
            <StatusBadge tone={status === 'PUBLISHED' ? 'success' : status === 'ARCHIVED' ? 'warning' : 'neutral'}>{status}</StatusBadge>
            {isSuperAdmin && (
              <>
                <Button size="sm" variant="ghost" onClick={() => onToggleStatus(s, status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED')}>
                  {status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => onTogglePopular(s)}>
                  {s.isPopular ? 'Popular' : 'Set Popular'}
                </Button>
              </>
            )}
          </div>
        );
      },
    },
    { key: 'price', header: 'Price', render: (s) => <span className="text-slate-700 font-medium">{s.price || 'Not set'}</span> },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (s) => {
        const status: ContentStatus = s.status || (s.isArchived ? 'ARCHIVED' : s.isActive === false ? 'DRAFT' : 'PUBLISHED');
        const canEdit = canWrite && (isSuperAdmin || status === 'DRAFT');
        return (
          <div className="flex justify-end gap-2">
            {canWrite && (
              <>
                <Button variant="secondary" size="sm" disabled={!canEdit} onClick={() => onEdit(s, status)}>Edit</Button>
                <Button variant="danger" size="sm" disabled={!canEdit} onClick={() => onDelete(s)}>Delete</Button>
              </>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <DataTable
      caption="Services catalog"
      columns={columns}
      rows={services}
      rowKey={(s) => s._id}
      loading={loading}
      emptyMessage="No services found."
      pagination={{ ...pagination, onPageChange, onLimitChange, itemLabel: 'services' }}
    />
  );
}
