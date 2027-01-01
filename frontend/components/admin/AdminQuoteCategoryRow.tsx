'use client';

import { useState } from 'react';
import { CONTENT_STATUS, type ContentStatus, type QuoteCategoryResponse } from '@servicedunia/contracts';
import { Button } from '@/components/ui/Button';
import { CheckCircleIcon, CloseIcon, DocumentIcon, PencilIcon, StatusIcon, TrashIcon } from '@/components/ui/Icons';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function AdminQuoteCategoryRow({
  category,
  isSuper,
  busy,
  onSaveName,
  onToggleStatus,
  onDelete,
}: {
  category: QuoteCategoryResponse;
  isSuper: boolean;
  busy: boolean;
  onSaveName: (category: QuoteCategoryResponse, name: string) => Promise<boolean>;
  onToggleStatus: (category: QuoteCategoryResponse, next: ContentStatus) => void;
  onDelete: (category: QuoteCategoryResponse) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(category.name);

  return (
    <li className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
      {editing ? (
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <input
            type="text"
            aria-label="Edit category name"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            className="h-9 flex-1 min-w-[160px] rounded-lg border border-[var(--brand-border)] px-2.5 text-xs"
          />
          <Button
            size="sm"
            variant="primary"
            disabled={busy || !editName.trim()}
            onClick={() => onSaveName(category, editName.trim()).then((ok) => ok && setEditing(false))}
          >
            Save
          </Button>
          <Button size="sm" variant="ghost" iconOnly icon={<CloseIcon />} aria-label="Cancel rename" onClick={() => setEditing(false)} />
        </div>
      ) : (
        <>
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-bold text-[var(--brand-text)] truncate">{category.name}</span>
            <span className="text-[var(--brand-muted)]">/{category.slug}</span>
            <StatusBadge tone={category.status === CONTENT_STATUS.PUBLISHED ? 'success' : 'neutral'} icon={<StatusIcon status={category.status} />}>
              {category.status}
            </StatusBadge>
          </div>
          <div className="flex items-center gap-1.5">
            {(isSuper || category.status === CONTENT_STATUS.DRAFT) && (
              <Button size="sm" variant="secondary" iconOnly icon={<PencilIcon />} aria-label={`Edit ${category.name}`} disabled={busy} onClick={() => { setEditName(category.name); setEditing(true); }} />
            )}
            {isSuper && (category.status !== CONTENT_STATUS.PUBLISHED ? (
              <Button size="sm" variant="success" iconOnly icon={<CheckCircleIcon />} aria-label={`Publish ${category.name}`} disabled={busy} onClick={() => onToggleStatus(category, CONTENT_STATUS.PUBLISHED)} />
            ) : (
              <Button size="sm" variant="ghost" iconOnly icon={<DocumentIcon />} aria-label={`Move ${category.name} to Draft`} disabled={busy} onClick={() => onToggleStatus(category, CONTENT_STATUS.DRAFT)} />
            ))}
            {isSuper && (
              <Button size="sm" variant="danger" iconOnly icon={<TrashIcon />} aria-label={`Delete ${category.name}`} disabled={busy} onClick={() => onDelete(category)} />
            )}
          </div>
        </>
      )}
    </li>
  );
}
