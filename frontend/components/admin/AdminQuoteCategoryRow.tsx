'use client';

import { CONTENT_STATUS, type ContentStatus, type QuoteCategoryResponse } from '@servicedunia/contracts';
import type { CategoryTreeNode } from '@/lib/quote-category-tree';
import { Button } from '@/components/ui/Button';
import { CheckCircleIcon, DocumentIcon, PencilIcon, PlusIcon, StatusIcon, TrashIcon } from '@/components/ui/Icons';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function AdminQuoteCategoryRow({
  node,
  expanded,
  canWrite = true,
  isSuper,
  busy,
  onToggleExpand,
  onAddChild,
  onEdit,
  onToggleStatus,
  onDelete,
}: {
  node: CategoryTreeNode;
  expanded: boolean;
  canWrite?: boolean;
  isSuper: boolean;
  busy: boolean;
  onToggleExpand: () => void;
  onAddChild: (parentId: string) => void;
  onEdit: (category: QuoteCategoryResponse) => void;
  onToggleStatus: (category: QuoteCategoryResponse, next: ContentStatus) => void;
  onDelete: (category: QuoteCategoryResponse) => void;
}) {
  const { category, depth, childCount, unpublishedParentWarning } = node;
  const blockedDelete = (category.productCount ?? 0) > 0 || childCount > 0;

  return (
    <li className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
      <div className="flex items-center gap-2 min-w-0 flex-1" style={{ paddingLeft: `${depth * 20}px` }}>
        {childCount > 0 ? (
          <button
            type="button"
            onClick={onToggleExpand}
            aria-expanded={expanded}
            aria-label={`${expanded ? 'Collapse' : 'Expand'} ${category.name}`}
            className="sd-compact inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--brand-border)] text-[var(--brand-muted)] hover:border-[var(--brand-primary)]"
          >
            <span aria-hidden="true">{expanded ? '▾' : '▸'}</span>
          </button>
        ) : (
          <span className="inline-block w-7 shrink-0 text-center text-[var(--brand-muted)]" aria-hidden="true">•</span>
        )}
        {category.imageUrl && (
          <img
            src={category.imageUrl}
            alt={category.imageAlt || category.name}
            className="h-8 w-8 shrink-0 rounded border border-[var(--brand-border)] object-cover bg-slate-50"
          />
        )}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-bold text-[var(--brand-text)] truncate">{category.name}</span>
            <span className="text-[var(--brand-muted)]">/{category.slug}</span>
            <StatusBadge tone={category.status === CONTENT_STATUS.PUBLISHED ? 'success' : 'neutral'} icon={<StatusIcon status={category.status} />}>
              {category.status}
            </StatusBadge>
            {typeof category.productCount === 'number' && category.productCount > 0 && (
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-[var(--brand-text)]">
                {category.productCount} {category.productCount === 1 ? 'product' : 'products'}
              </span>
            )}
            {childCount > 0 && (
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-[var(--brand-muted)]">
                {childCount} {childCount === 1 ? 'child' : 'children'}
              </span>
            )}
            {unpublishedParentWarning && (
              <StatusBadge tone="warning">Unpublished Parent</StatusBadge>
            )}
          </div>
          {category.description && (
            <p className="text-[11px] text-[var(--brand-muted)] truncate max-w-xl">{category.description}</p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        {canWrite && (
          <Button size="sm" variant="ghost" iconOnly icon={<PlusIcon />} aria-label={`Add subcategory under ${category.name}`} disabled={busy} onClick={() => onAddChild(category.id)} />
        )}
        {canWrite && (isSuper || category.status === CONTENT_STATUS.DRAFT) && (
          <Button size="sm" variant="secondary" iconOnly icon={<PencilIcon />} aria-label={`Edit ${category.name}`} disabled={busy} onClick={() => onEdit(category)} />
        )}
        {isSuper && (category.status !== CONTENT_STATUS.PUBLISHED ? (
          <Button size="sm" variant="success" iconOnly icon={<CheckCircleIcon />} aria-label={`Publish ${category.name}`} disabled={busy} onClick={() => onToggleStatus(category, CONTENT_STATUS.PUBLISHED)} />
        ) : (
          <Button size="sm" variant="ghost" iconOnly icon={<DocumentIcon />} aria-label={`Move ${category.name} to Draft`} disabled={busy} onClick={() => onToggleStatus(category, CONTENT_STATUS.DRAFT)} />
        ))}
        {isSuper && (
          <Button
            size="sm"
            variant="danger"
            iconOnly
            icon={<TrashIcon />}
            aria-label={blockedDelete ? `Cannot delete ${category.name} while in use` : `Delete ${category.name}`}
            disabled={busy || blockedDelete}
            onClick={() => onDelete(category)}
          />
        )}
      </div>
    </li>
  );
}
