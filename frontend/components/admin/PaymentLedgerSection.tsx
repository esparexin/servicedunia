'use client';

import { useState } from 'react';
import type { PaymentMethod, PaymentSummaryDto, PaymentTransactionDto } from '@servicedunia/contracts';
import { adminRefundCredit, adminReversePayment } from '@/lib/billing-api';
import { AppApiError } from '@/lib/http-client';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { Button } from '@/components/ui/Button';
import { FormInput } from '@/components/ui/FormField';
import { ConfirmDialog } from '@/components/ui/ModalDialog';
import { PaginationBar } from '@/components/ui/PaginationBar';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';

const nextRefundKey = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `rf-${Date.now()}`);

export function PaymentLedgerSection({
  token, jobSheetId, isSuperAdmin, summary, payments, method, referenceNumber, onUpdated,
}: {
  token: string;
  jobSheetId: string;
  isSuperAdmin: boolean;
  summary: PaymentSummaryDto;
  payments: PaymentTransactionDto[];
  method: PaymentMethod;
  referenceNumber: string;
  onUpdated: () => void;
}) {
  const { busy, notice, fieldErrors, setFieldErrors, clearFieldError, clearNotice, runMutation } = useMutationFeedback();
  const [actionReason, setActionReason] = useState('');
  const [refundKey, setRefundKey] = useState<string>(() => nextRefundKey());
  const [pendingAction, setPendingAction] = useState<{ type: 'reverse'; tx: PaymentTransactionDto } | { type: 'refund' } | null>(null);
  const [page, setPage] = useState(1);
  const perPage = 10;
  const visiblePayments = payments.length > perPage ? payments.slice((page - 1) * perPage, page * perPage) : payments;

  const requestAction = (action: { type: 'reverse'; tx: PaymentTransactionDto } | { type: 'refund' }) => {
    if (actionReason.trim().length < 3) {
      setFieldErrors({ reason: 'Audit reason (min 3 characters) is required before confirming.' });
      return;
    }
    setPendingAction(action);
  };

  const executeConfirmed = async () => {
    if (!pendingAction) return;
    const reason = actionReason.trim();
    if (pendingAction.type === 'reverse') {
      const targetId = pendingAction.tx._id;
      const res = await runMutation(() => adminReversePayment(token, jobSheetId, targetId, { reason }), 'Payment reversed via immutable ledger entry.');
      setPendingAction(null);
      if (res) { setActionReason(''); onUpdated(); }
      return;
    }
    const res = await runMutation(async () => {
      try {
        return await adminRefundCredit(token, jobSheetId, {
          method, amount: summary.refundableCredit, referenceNumber: referenceNumber || undefined, reason, idempotencyKey: refundKey,
        });
      } catch (err: unknown) {
        if (err instanceof AppApiError && err.retryable) {
          onUpdated();
          throw new AppApiError({ ...err, message: 'Refund status was interrupted. Server ledger refreshed — check receipts before retrying.' });
        }
        throw err;
      }
    }, 'Customer credit refund recorded.');
    setPendingAction(null);
    if (res) { setActionReason(''); setRefundKey(nextRefundKey()); onUpdated(); }
  };

  return (
    <div className="space-y-3">
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}

      {isSuperAdmin && (summary.refundableCredit > 0 || payments.some((p) => p.status === 'RECORDED')) && (
        <div className="flex flex-wrap items-end gap-2 bg-[var(--brand-surface-subtle)] p-3 rounded-lg border border-[var(--brand-border)]">
          <div className="w-full sm:flex-1 sm:min-w-[220px]">
            <FormInput
              label="Super Admin Audit Reason"
              required
              value={actionReason}
              error={fieldErrors.reason}
              onChange={(e) => { clearFieldError('reason'); setActionReason(e.target.value); }}
              placeholder="Required for payment reversal or credit refund"
            />
          </div>
          {summary.refundableCredit > 0 && (
            <Button type="button" size="sm" variant="secondary" disabled={busy} onClick={() => requestAction({ type: 'refund' })}>
              Refund Credit ₹{summary.refundableCredit.toFixed(2)}
            </Button>
          )}
        </div>
      )}

      {payments.length > 0 && (
        <div className="divide-y divide-[var(--brand-border-subtle)] border border-[var(--brand-border)] rounded-lg text-xs">
          {visiblePayments.map((tx) => (
            <div key={tx._id} className="px-3 py-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <strong className="text-[var(--brand-text)]">{tx.receiptNumber}</strong> · {tx.kind} · {tx.method}
                {tx.referenceNumber && <span className="text-[var(--brand-muted)]"> · Ref: {tx.referenceNumber}</span>}
                {tx.reason && <span className="block text-[var(--brand-muted)]">Reason: {tx.reason}</span>}
              </div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-[var(--brand-text)]">₹{Number(tx.signedAmount).toFixed(2)}</span>
                <StatusBadge tone={tx.status === 'REVERSED' ? 'danger' : 'info'}>{tx.status}</StatusBadge>
                {isSuperAdmin && tx.status === 'RECORDED' && (tx.kind === 'ADVANCE' || tx.kind === 'PARTIAL' || tx.kind === 'FULL') && (
                  <Button type="button" size="sm" variant="danger" disabled={busy} onClick={() => requestAction({ type: 'reverse', tx })}>
                    Reverse
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      {payments.length > perPage && (
        <PaginationBar page={page} pages={Math.max(1, Math.ceil(payments.length / perPage))} limit={perPage} total={payments.length} onPageChange={setPage} itemLabel="transactions" />
      )}
      <ConfirmDialog
        open={Boolean(pendingAction)}
        title={pendingAction?.type === 'reverse' ? 'Confirm Payment Reversal' : 'Confirm Customer Credit Refund'}
        message={
          pendingAction?.type === 'reverse'
            ? `Reverse receipt ${pendingAction.tx.receiptNumber} (₹${pendingAction.tx.amount.toFixed(2)})? Reason: "${actionReason.trim()}"`
            : `Refund customer credit of ₹${summary.refundableCredit.toFixed(2)} via ${method}? Reason: "${actionReason.trim()}"`
        }
        confirmLabel={pendingAction?.type === 'reverse' ? 'Reverse Payment' : 'Record Refund'}
        danger
        loading={busy}
        onConfirm={executeConfirmed}
        onCancel={() => setPendingAction(null)}
      />
    </div>
  );
}
