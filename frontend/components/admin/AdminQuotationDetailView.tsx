'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { API_ENDPOINTS, PERMISSIONS, QUOTE_STATUS, canTransitionQuotation, type AdminQuotationDetail, type QuoteStatus } from '@servicedunia/contracts';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { downloadAdminAuthorizedBlob, fetchAdminQuotationById, resolveAdminQuotationItems, updateAdminQuotationStatus } from '@/lib/quote-admin-api';
import { PermissionGate } from '@/components/auth/PermissionGate';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/Card';
import { ErrorView } from '@/components/ui/ErrorView';
import { ArrowLeftIcon } from '@/components/ui/Icons';
import { ConfirmDialog } from '@/components/ui/ModalDialog';
import { SkeletonPanel } from '@/components/ui/SkeletonPanel';
import { StateBanner } from '@/components/ui/StateBanner';
import { QuoteDocumentView } from '@/components/quote/QuoteDocumentView';
import { QuotePriceResolveForm } from './QuotePriceResolveForm';

const STATUS_TRANSITIONS: QuoteStatus[] = [QUOTE_STATUS.DRAFT, QUOTE_STATUS.ISSUED, QUOTE_STATUS.DELIVERED, QUOTE_STATUS.REJECTED];

export function AdminQuotationDetailView({ id }: { id: string }) {
  const { token, can } = useAdminAuth();
  const canRead = can(PERMISSIONS.QUOTE_QUOTATIONS_READ);
  const canPrice = can(PERMISSIONS.QUOTE_QUOTATIONS_PRICE);
  const canStatus = can(PERMISSIONS.QUOTE_QUOTATIONS_STATUS);
  const canExport = can(PERMISSIONS.QUOTE_QUOTATIONS_EXPORT);
  const [quotation, setQuotation] = useState<AdminQuotationDetail | null>(null);
  const [loadedId, setLoadedId] = useState('');
  const [reloadNonce, setReloadNonce] = useState(0);
  const [confirmNext, setConfirmNext] = useState<QuoteStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token || !canRead) return;
    const c = new AbortController();
    fetchAdminQuotationById(token, id, c.signal)
      .then((doc) => {
        if (c.signal.aborted) return;
        setQuotation(doc);
        setError('');
        setLoadedId(id);
      })
      .catch((err: unknown) => {
        if (c.signal.aborted) return;
        setError(err instanceof Error ? err.message : 'Unable to load quotation.');
        setLoadedId(id);
      });
    return () => c.abort();
  }, [token, canRead, id, reloadNonce]);

  const runTransition = async (status: QuoteStatus) => {
    if (!token || !quotation || !canStatus) return;
    setBusy(true);
    setError('');
    try {
      setQuotation(await updateAdminQuotationStatus(token, quotation.id, status));
      setConfirmNext(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Status update failed.');
    } finally {
      setBusy(false);
    }
  };

  if (!canRead) return <PermissionGate anyOf={[PERMISSIONS.QUOTE_QUOTATIONS_READ]}>{null}</PermissionGate>;
  if (loadedId !== id) return <SkeletonPanel variant="detail" label="Loading quotation details" />;
  if (!quotation) {
    return (
      <div className="space-y-4">
        <Link href="/admin/quotations" className="sd-compact inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--brand-primary)] hover:underline">
          <ArrowLeftIcon /> Back to Quotations
        </Link>
        <ErrorView message={error || 'Quotation not found.'} onRetry={() => setReloadNonce((n) => n + 1)} />
      </div>
    );
  }

  const availableNext = STATUS_TRANSITIONS.filter((s) => s !== quotation.status && canTransitionQuotation(quotation.status, s));
  const handleDownloadPdf = () => {
    if (!token) return;
    downloadAdminAuthorizedBlob(token, API_ENDPOINTS.ADMIN.QUOTATION_PDF(quotation.id), `${quotation.referenceNumber}.pdf`)
      .catch((err) => setError(err instanceof Error ? err.message : 'PDF download failed'));
  };

  return (
    <div className="max-w-5xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link href="/admin/quotations" className="sd-compact inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--brand-border)] bg-white px-3 text-xs font-semibold text-[var(--brand-text)] hover:border-[var(--brand-primary)]">
          <ArrowLeftIcon /> Quotations
        </Link>
        <div className="flex items-center gap-2">
          {canExport && <Button size="sm" variant="outline" onClick={handleDownloadPdf}>Download PDF</Button>}
          <Button size="sm" variant="ghost" onClick={() => window.print()}>Print</Button>
        </div>
      </div>

      <PageHeader
        title={`Quotation ${quotation.referenceNumber}`}
        action={canStatus ? (
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            {availableNext.map((nextStatus) => (
              <Button key={nextStatus} size="sm" variant={nextStatus === QUOTE_STATUS.REJECTED ? 'danger' : nextStatus === QUOTE_STATUS.ISSUED ? 'accent' : 'secondary'} disabled={busy} onClick={() => setConfirmNext(nextStatus)}>
                Mark {nextStatus}
              </Button>
            ))}
          </div>
        ) : undefined}
      />

      {error && <StateBanner tone="error" message={error} onDismiss={() => setError('')} />}

      {canPrice && (
        <QuotePriceResolveForm quotation={quotation} onSubmit={async (payload) => { if (token) setQuotation(await resolveAdminQuotationItems(token, quotation.id, payload)); }} />
      )}

      <QuoteDocumentView quotation={quotation} />

      {quotation.revisions && quotation.revisions.length > 0 && (
        <section className="border border-[var(--brand-border)] rounded-xl bg-white p-4 space-y-2 text-xs">
          <h2 className="font-bold uppercase tracking-wide text-[var(--brand-muted)]">Immutable Revision History ({quotation.revisions.length})</h2>
          <ul className="divide-y divide-[var(--brand-border-subtle)]">
            {quotation.revisions.map((rev) => (
              <li key={rev.id} className="py-2 flex flex-wrap justify-between gap-2">
                <span className="font-semibold text-[var(--brand-text)]">Revision #{rev.revisionNumber}</span>
                <span className="text-[var(--brand-muted)]">Total: ₹{(rev.grandTotalPaise / 100).toFixed(2)} · {new Date(rev.createdAt).toLocaleString('en-IN')}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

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
    </div>
  );
}
