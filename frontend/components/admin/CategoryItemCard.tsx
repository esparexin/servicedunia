'use client';

import type { Category, ContentStatus } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function CategoryItemCard({
  category,
  isSuperAdmin,
  selected,
  onToggleSelect,
  onEdit,
  onToggleStatus,
  onDelete,
}: {
  category: Category;
  isSuperAdmin: boolean;
  selected: boolean;
  onToggleSelect: () => void;
  onEdit: (status: ContentStatus) => void;
  onToggleStatus: (next: ContentStatus) => void;
  onDelete: () => void;
}) {
  const status: ContentStatus = category.status || (category.isArchived ? 'ARCHIVED' : category.isActive === false ? 'DRAFT' : 'PUBLISHED');
  const canEdit = isSuperAdmin || status === 'DRAFT';

  return (
    <SectionCard className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          {isSuperAdmin && (
            <input type="checkbox" aria-label={`Select ${category.name}`} checked={selected} onChange={onToggleSelect} className="mt-1" />
          )}
          <div>
            <p className="font-extrabold text-[var(--brand-primary)]">{category.name}</p>
            <div className="flex flex-wrap gap-1.5 mt-1">
              <StatusBadge tone={status === 'PUBLISHED' ? 'success' : status === 'ARCHIVED' ? 'warning' : 'neutral'}>{status}</StatusBadge>
            </div>
          </div>
        </div>
        {isSuperAdmin && (
          <Button size="sm" variant="ghost" onClick={() => onToggleStatus(status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED')}>
            {status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
          </Button>
        )}
      </div>
      <p className="text-slate-600 text-sm line-clamp-2 min-h-[40px]">{category.description || 'No description provided.'}</p>
      <div className="flex gap-2 pt-3 border-t border-slate-100 mt-auto">
        <Button variant="secondary" size="sm" className="flex-1" disabled={!canEdit} onClick={() => onEdit(status)}>Edit</Button>
        <Button variant="danger" size="sm" className="flex-1" disabled={!canEdit} onClick={onDelete}>Delete</Button>
      </div>
    </SectionCard>
  );
}
