'use client';

import { useState } from 'react';
import {
  CONTENT_STATUS,
  type BulkPublicationResultDto,
  type ContentStatus,
  type PublicationEntityType,
} from '@servicedunia/contracts';
import type { FilterOption } from '@/components/ui/SearchFilterBar';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ModalDialog';
import { PublicationAuditModal } from './PublicationAuditModal';

export const PUBLICATION_STATUS_FILTERS: FilterOption[] = [
  { label: 'All', value: 'all' },
  { label: 'Draft', value: CONTENT_STATUS.DRAFT },
  { label: 'Published', value: CONTENT_STATUS.PUBLISHED },
  { label: 'Archived', value: CONTENT_STATUS.ARCHIVED },
];

export function formatBulkPublicationNotice(result: BulkPublicationResultDto): string {
  const parts = [`${result.updatedCount} updated to ${result.status}`];
  if (result.unchangedCount > 0) parts.push(`${result.unchangedCount} unchanged`);
  if (result.failed.length > 0) parts.push(`${result.failed.length} failed`);
  return `Bulk publication complete: ${parts.join(', ')}.`;
}

export function BulkPublicationBar({
  token,
  entityType,
  isSuperAdmin,
  pageIds,
  selectedIds,
  allSelected,
  busy,
  onTogglePage,
  onClear,
  onBulkUpdate,
}: {
  token: string;
  entityType: PublicationEntityType;
  isSuperAdmin: boolean;
  pageIds: string[];
  selectedIds: string[];
  allSelected: boolean;
  busy: boolean;
  onTogglePage: () => void;
  onClear: () => void;
  onBulkUpdate: (status: ContentStatus) => Promise<void>;
}) {
  const [confirmStatus, setConfirmStatus] = useState<ContentStatus | null>(null);
  const [auditOpen, setAuditOpen] = useState(false);

  if (!isSuperAdmin) return null;

  return (
    <div className="bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
      <div className="flex flex-wrap items-center gap-3">
        <label className="inline-flex items-center gap-2 font-semibold text-[var(--brand-text)] cursor-pointer">
          <input type="checkbox" checked={allSelected} disabled={pageIds.length === 0} onChange={onTogglePage} />
          <span>Select page ({pageIds.length})</span>
        </label>
        <span className="font-semibold text-[var(--brand-muted)]">{selectedIds.length} selected</span>
        {selectedIds.length > 0 && (
          <Button size="sm" variant="ghost" onClick={onClear}>Clear</Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {selectedIds.length > 0 && (
          <>
            <Button size="sm" variant="primary" disabled={busy} onClick={() => setConfirmStatus(CONTENT_STATUS.PUBLISHED)}>
              Publish
            </Button>
            <Button size="sm" variant="secondary" disabled={busy} onClick={() => setConfirmStatus(CONTENT_STATUS.DRAFT)}>
              Set Draft
            </Button>
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => setConfirmStatus(CONTENT_STATUS.ARCHIVED)}>
              Archive
            </Button>
          </>
        )}
        <Button size="sm" variant="ghost" onClick={() => setAuditOpen(true)}>
          Audit History
        </Button>
      </div>

      <ConfirmDialog
        open={Boolean(confirmStatus)}
        title="Confirm Bulk Status Change"
        message={`Change publication status to ${confirmStatus || ''} for ${selectedIds.length} selected item(s)?`}
        confirmLabel="Confirm"
        danger={confirmStatus === CONTENT_STATUS.ARCHIVED}
        loading={busy}
        onConfirm={async () => {
          if (!confirmStatus) return;
          const target = confirmStatus;
          setConfirmStatus(null);
          await onBulkUpdate(target);
        }}
        onCancel={() => setConfirmStatus(null)}
      />

      <PublicationAuditModal open={auditOpen} onClose={() => setAuditOpen(false)} token={token} entityType={entityType} />
    </div>
  );
}
