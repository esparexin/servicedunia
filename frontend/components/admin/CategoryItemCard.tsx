'use client';

import type { Category, ContentStatus } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function CategoryItemCard({
  category,
  isSuperAdmin,
  canWrite = true,
  selected,
  onToggleSelect,
  onEdit,
  onToggleStatus,
  onDelete,
}: {
  category: Category;
  isSuperAdmin: boolean;
  canWrite?: boolean;
  selected: boolean;
  onToggleSelect: () => void;
  onEdit: (status: ContentStatus) => void;
  onToggleStatus: (next: ContentStatus) => void;
  onDelete: () => void;
}) {
  const status: ContentStatus = category.status || (category.isArchived ? 'ARCHIVED' : category.isActive === false ? 'DRAFT' : 'PUBLISHED');
  const canEdit = canWrite && (isSuperAdmin || status === 'DRAFT');

  return (
    <SectionCard className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {isSuperAdmin && (
            <input type="checkbox" aria-label={`Select ${category.name}`} checked={selected} onChange={onToggleSelect} className="w-4 h-4 accent-[var(--brand-primary)] shrink-0" />
          )}
          <p className="font-bold text-sm text-[var(--brand-primary)] truncate">{category.name}</p>
          <StatusBadge tone={status === 'PUBLISHED' ? 'success' : status === 'ARCHIVED' ? 'warning' : 'neutral'}>{status}</StatusBadge>
        </div>
        {isSuperAdmin && (
          <Button size="sm" variant="ghost" onClick={() => onToggleStatus(status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED')}>
            {status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
          </Button>
        )}
      </div>
      {category.description && <p className="text-[var(--brand-muted)] text-xs line-clamp-2">{category.description}</p>}
      <div className="flex justify-end gap-1.5 pt-2 border-t border-[var(--brand-border-subtle)] mt-auto">
        <Button variant="outline" size="sm" disabled={!canEdit} onClick={() => onEdit(status)}>Edit</Button>
        <Button variant="danger" size="sm" disabled={!canEdit} onClick={onDelete}>Delete</Button>
      </div>
    </SectionCard>
  );
}
