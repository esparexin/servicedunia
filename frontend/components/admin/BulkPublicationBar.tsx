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
import { HistoryIcon } from '@/components/ui/Icons';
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
  showAuditButton = true,
  summaryLabel,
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
  showAuditButton?: boolean;
  summaryLabel?: string;
  onTogglePage: () => void;
  onClear: () => void;
  onBulkUpdate: (status: ContentStatus) => Promise<void>;
}) {
  const [confirmStatus, setConfirmStatus] = useState<ContentStatus | null>(null);
  const [auditOpen, setAuditOpen] = useState(false);

  if (!isSuperAdmin && !summaryLabel) return null;

  const hasSelection = isSuperAdmin && selectedIds.length > 0;

  return (
    <div className="space-y-2 text-xs">
      <div className="flex items-center justify-between gap-2 px-0.5">
        {isSuperAdmin ? (
          <label className="sd-compact inline-flex items-center gap-2 font-semibold text-[var(--brand-text)] cursor-pointer">
            <input type="checkbox" className="w-4 h-4 accent-[var(--brand-primary)] shrink-0" checked={allSelected} disabled={pageIds.length === 0} onChange={onTogglePage} />
            <span>Select page ({pageIds.length})</span>
          </label>
        ) : <span />}
        <div className="flex items-center gap-2.5">
          {summaryLabel && <span className="font-semibold text-[var(--brand-muted)]">{summaryLabel}</span>}
          {isSuperAdmin && showAuditButton && (
            <Button size="sm" variant="ghost" icon={<HistoryIcon />} onClick={() => setAuditOpen(true)}>Audit History</Button>
          )}
        </div>
      </div>

      {hasSelection && (
        <div className="bg-[var(--brand-primary-light)] border border-[var(--brand-info-border)] rounded-lg px-2.5 py-2 flex flex-wrap items-center justify-between gap-2">
          <span className="font-bold text-[var(--brand-primary)]">{selectedIds.length} selected</span>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button size="sm" variant="primary" disabled={busy} onClick={() => setConfirmStatus(CONTENT_STATUS.PUBLISHED)}>
              Publish
            </Button>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => setConfirmStatus(CONTENT_STATUS.DRAFT)}>
              Draft
            </Button>
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => setConfirmStatus(CONTENT_STATUS.ARCHIVED)}>
              Archive
            </Button>
            <Button size="sm" variant="ghost" onClick={onClear}>Clear</Button>
          </div>
        </div>
      )}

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

      {showAuditButton && (
        <PublicationAuditModal open={auditOpen} onClose={() => setAuditOpen(false)} token={token} entityType={entityType} />
      )}
    </div>
  );
}
