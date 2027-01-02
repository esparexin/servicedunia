'use client';

import { CONTENT_STATUS, type ContentStatus, type QuoteCategoryResponse } from '@servicedunia/contracts';
import type { CategoryTreeNode } from '@/lib/quote-category-tree';
import { Button } from '@/components/ui/Button';
import { CheckCircleIcon, DocumentIcon, GridIcon, PencilIcon, PlusIcon, StatusIcon, TrashIcon } from '@/components/ui/Icons';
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
  const metaParts = [
    `/${category.slug}`,
    typeof category.productCount === 'number' && category.productCount > 0
      ? `${category.productCount} ${category.productCount === 1 ? 'product' : 'products'}`
      : null,
    childCount > 0 ? `${childCount} ${childCount === 1 ? 'subcategory' : 'subcategories'}` : null,
  ].filter(Boolean);

  return (
    <li className="px-3.5 sm:px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs hover:bg-[var(--brand-surface-subtle)]/70 transition-colors">
      <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1" style={{ paddingLeft: `${depth * 20}px` }}>
        {childCount > 0 ? (
          <button
            type="button"
            onClick={onToggleExpand}
            aria-expanded={expanded}
            aria-label={`${expanded ? 'Collapse' : 'Expand'} ${category.name}`}
            className="sd-compact inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--brand-muted)] hover:bg-[var(--brand-primary-light)] hover:text-[var(--brand-primary)] transition-colors cursor-pointer"
          >
            <svg className={`w-4 h-4 transition-transform ${expanded ? 'rotate-0' : '-rotate-90'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="m6 9 6 6 6-6" />
            </svg>
          </button>
        ) : (
          <span className={`inline-block w-8 shrink-0 ${depth > 0 ? 'h-4 border-l border-b border-[var(--brand-border-strong)] rounded-bl-sm ml-1.5 -mt-1' : ''}`} aria-hidden="true" />
        )}

        <div className="h-9 w-9 shrink-0 rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface-subtle)] flex items-center justify-center overflow-hidden">
          {category.imageUrl ? (
            <img src={category.imageUrl} alt={category.imageAlt || category.name} className="h-full w-full object-contain p-0.5" />
          ) : (
            <GridIcon className="w-4 h-4 text-[var(--brand-muted)]" />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-sm text-[var(--brand-text)] truncate">{category.name}</span>
            <StatusBadge tone={category.status === CONTENT_STATUS.PUBLISHED ? 'success' : 'neutral'} icon={<StatusIcon status={category.status} />}>
              {category.status}
            </StatusBadge>
            {unpublishedParentWarning && <StatusBadge tone="warning">Unpublished Parent</StatusBadge>}
          </div>
          <p className="text-[11px] text-[var(--brand-muted)] truncate">{metaParts.join(' · ')}</p>
        </div>
      </div>

      <div className="inline-flex items-center self-end sm:self-center gap-1 rounded-lg bg-[var(--brand-surface-subtle)] p-1 border border-[var(--brand-border-subtle)] shrink-0">
        {canWrite && (
          <Button size="sm" variant="ghost" className="border-0 bg-transparent hover:bg-white" iconOnly icon={<PlusIcon />} aria-label={`Add subcategory under ${category.name}`} disabled={busy} onClick={() => onAddChild(category.id)} />
        )}
        {canWrite && (isSuper || category.status === CONTENT_STATUS.DRAFT) && (
          <Button size="sm" variant="ghost" className="border-0 bg-transparent text-[var(--brand-primary)] hover:bg-white" iconOnly icon={<PencilIcon />} aria-label={`Edit ${category.name}`} disabled={busy} onClick={() => onEdit(category)} />
        )}
        {isSuper && (category.status !== CONTENT_STATUS.PUBLISHED ? (
          <Button
            size="sm"
            variant="ghost"
            className="border-0 bg-transparent text-[var(--brand-success)] hover:bg-white"
            iconOnly
            icon={<CheckCircleIcon />}
            aria-label={`Publish ${category.name}`}
            disabled={busy}
            onClick={() => onToggleStatus(category, CONTENT_STATUS.PUBLISHED)}
          />
        ) : (
          <Button size="sm" variant="ghost" className="border-0 bg-transparent hover:bg-white" iconOnly icon={<DocumentIcon />} aria-label={`Move ${category.name} to Draft`} disabled={busy} onClick={() => onToggleStatus(category, CONTENT_STATUS.DRAFT)} />
        ))}
        {isSuper && (
          <Button
            size="sm" variant="ghost" className="border-0 bg-transparent text-[var(--brand-error)] hover:bg-white" iconOnly icon={<TrashIcon />}
            aria-label={blockedDelete ? `Cannot delete ${category.name} while in use` : `Delete ${category.name}`}
            disabled={busy || blockedDelete} onClick={() => onDelete(category)}
          />
        )}
      </div>
    </li>
  );
}
