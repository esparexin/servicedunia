'use client';

import { useState } from 'react';
import {
  API_ENDPOINTS,
  QUOTE_STATUS,
  canTransitionQuotation,
  type AdminQuotationDetail,
  type QuoteStatus,
} from '@servicedunia/contracts';
import {
  downloadAdminAuthorizedBlob,
  resolveAdminQuotationItems,
  updateAdminQuotationStatus,
} from '@/lib/quote-admin-api';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog, ModalDialog } from '@/components/ui/ModalDialog';
import { StateBanner } from '@/components/ui/StateBanner';
import { QuoteDocumentView } from '@/components/quote/QuoteDocumentView';
import { QuotePriceResolveForm } from './QuotePriceResolveForm';

const STATUS_TRANSITIONS: QuoteStatus[] = [
  QUOTE_STATUS.DRAFT,
  QUOTE_STATUS.ISSUED,
  QUOTE_STATUS.DELIVERED,
  QUOTE_STATUS.REJECTED,
];

export function AdminQuotationDetailModal({
  token,
  quotation,
  onClose,
  onUpdated,
}: {
  token: string;
  quotation: AdminQuotationDetail | null;
  onClose: () => void;
  onUpdated: (next: AdminQuotationDetail) => void;
}) {
  const [confirmNext, setConfirmNext] = useState<QuoteStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!quotation) return null;
  const availableNext = STATUS_TRANSITIONS.filter(
    (s) => s !== quotation.status && canTransitionQuotation(quotation.status, s),
  );

  const runTransition = async (status: QuoteStatus) => {
    setBusy(true);
    setError('');
    try {
      const updated = await updateAdminQuotationStatus(token, quotation.id, status);
      onUpdated(updated);
      setConfirmNext(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Status update failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <ModalDialog open={Boolean(quotation)} onClose={onClose} title={`Quotation ${quotation.referenceNumber}`} maxWidthClass="max-w-4xl">
        <div className="space-y-4">
          {error && <StateBanner tone="error" message={error} onDismiss={() => setError('')} />}

          <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
            <div className="flex flex-wrap items-center gap-2">
              {availableNext.map((nextStatus) => (
                <Button
                  key={nextStatus}
                  size="sm"
                  variant={nextStatus === QUOTE_STATUS.REJECTED ? 'danger' : nextStatus === QUOTE_STATUS.ISSUED ? 'accent' : 'secondary'}
                  disabled={busy}
                  onClick={() => setConfirmNext(nextStatus)}
                >
                  Mark {nextStatus}
                </Button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  downloadAdminAuthorizedBlob(
                    token,
                    API_ENDPOINTS.ADMIN.QUOTATION_PDF(quotation.id),
                    `${quotation.referenceNumber}.pdf`,
                  ).catch((err) => setError(err instanceof Error ? err.message : 'PDF download failed'))
                }
              >
                Download PDF
              </Button>
              <Button size="sm" variant="ghost" onClick={() => window.print()}>Print</Button>
            </div>
          </div>

          <QuotePriceResolveForm
            quotation={quotation}
            onSubmit={async (payload) => {
              const updated = await resolveAdminQuotationItems(token, quotation.id, payload);
              onUpdated(updated);
            }}
          />

          <QuoteDocumentView quotation={quotation} />

          {quotation.revisions && quotation.revisions.length > 0 && (
            <div className="border-t border-[var(--brand-border)] pt-3 space-y-1.5 text-xs">
              <h3 className="font-bold uppercase tracking-wide text-[var(--brand-muted)]">
                Immutable Revision History ({quotation.revisions.length})
              </h3>
              <ul className="divide-y divide-[var(--brand-border-subtle)] border border-[var(--brand-border)] rounded-lg bg-[var(--brand-surface-subtle)] px-3">
                {quotation.revisions.map((rev) => (
                  <li key={rev.id} className="py-1.5 flex flex-wrap justify-between gap-2">
                    <span className="font-semibold text-[var(--brand-text)]">Revision #{rev.revisionNumber}</span>
                    <span className="text-[var(--brand-muted)]">
                      Total: ₹{(rev.grandTotalPaise / 100).toFixed(2)} · {new Date(rev.createdAt).toLocaleString('en-IN')}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(confirmNext)}
        title="Confirm Quotation Transition"
        message={`Transition quotation ${quotation.referenceNumber} from "${quotation.status}" to "${confirmNext}"?`}
        confirmLabel={`Mark ${confirmNext || ''}`}
        danger={confirmNext === QUOTE_STATUS.REJECTED}
        loading={busy}
        onConfirm={() => confirmNext && runTransition(confirmNext)}
        onCancel={() => setConfirmNext(null)}
      />
    </>
  );
}
