'use client';

import { useState } from 'react';
import { PAGINATION_DEFAULTS, type PublicationAuditLogDto, type PublicationEntityType } from '@servicedunia/contracts';
import { adminGetPublicationAudit, EMPTY_PAGINATION } from '@/lib/api';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { PaginationBar } from '@/components/ui/PaginationBar';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function PublicationAuditModal({
  open,
  onClose,
  token,
  entityType,
}: {
  open: boolean;
  onClose: () => void;
  token: string;
  entityType?: PublicationEntityType;
}) {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState<number>(PAGINATION_DEFAULTS.DEFAULT_LIMIT);
  const { data, loading, error } = useAsyncResource(
    (signal) => adminGetPublicationAudit(token, { entityType, page, limit }, signal).then((res) => res.data),
    { items: [] as PublicationAuditLogDto[], pagination: EMPTY_PAGINATION },
    [token, entityType, page, limit, open],
    Boolean(open && token),
  );

  return (
    <ModalDialog open={open} onClose={onClose} title="Publication Audit History" maxWidthClass="max-w-2xl">
      <div className="space-y-3">
        {error && <StateBanner tone="error" message={error} />}
        {loading ? (
          <StateBanner tone="loading" message="Loading audit history..." />
        ) : data.items.length === 0 ? (
          <StateBanner tone="empty" message="No publication status changes recorded yet." />
        ) : (
          <div className="divide-y divide-[var(--brand-border-subtle)] border border-[var(--brand-border)] rounded-xl text-xs">
            {data.items.map((log) => (
              <div key={log._id} className="p-3 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-bold text-[var(--brand-text)] truncate">{log.entityTitle || log.entitySlug || log.entityId}</p>
                  <p className="text-[var(--brand-muted)]">
                    {log.actorEmail || 'Super Admin'} · {log.mode} · {new Date(log.createdAt).toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <StatusBadge tone="neutral">{log.previousStatus}</StatusBadge>
                  <span aria-hidden="true">→</span>
                  <StatusBadge tone={log.nextStatus === 'PUBLISHED' ? 'success' : log.nextStatus === 'ARCHIVED' ? 'warning' : 'neutral'}>
                    {log.nextStatus}
                  </StatusBadge>
                </div>
              </div>
            ))}
          </div>
        )}
        {!loading && data.pagination.total > 0 && (
          <PaginationBar
            {...data.pagination}
            onPageChange={setPage}
            onLimitChange={(next) => { setLimit(next); setPage(1); }}
            itemLabel="events"
          />
        )}
      </div>
    </ModalDialog>
  );
}
