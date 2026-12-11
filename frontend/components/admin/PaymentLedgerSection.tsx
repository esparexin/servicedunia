'use client';

import { useState } from 'react';
import type { PaymentMethod, PaymentSummaryDto, PaymentTransactionDto } from '@servicedunia/contracts';
import { adminRefundCredit, adminReversePayment } from '@/lib/billing-api';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { Button } from '@/components/ui/Button';
import { FormInput } from '@/components/ui/FormField';
import { PaginationBar } from '@/components/ui/PaginationBar';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function PaymentLedgerSection({
  token,
  jobSheetId,
  isSuperAdmin,
  summary,
  payments,
  method,
  referenceNumber,
  onUpdated,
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
  const { busy, notice, clearNotice, runMutation } = useMutationFeedback();
  const [actionReason, setActionReason] = useState('');
  const [page, setPage] = useState(1);
  const perPage = 10;
  const visiblePayments = payments.length > perPage ? payments.slice((page - 1) * perPage, page * perPage) : payments;

  const handleReverse = async (paymentId: string) => {
    const res = await runMutation(
      () => adminReversePayment(token, jobSheetId, paymentId, { reason: actionReason.trim() || 'Super Admin correction' }),
      'Payment reversed via immutable ledger entry.',
    );
    if (res) {
      setActionReason('');
      onUpdated();
    }
  };

  const handleRefundCredit = async () => {
    const res = await runMutation(
      () =>
        adminRefundCredit(token, jobSheetId, {
          method,
          amount: summary.refundableCredit,
          referenceNumber: referenceNumber || undefined,
          reason: actionReason.trim() || 'Overpayment customer credit refund',
          idempotencyKey: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `rf-${Date.now()}`,
        }),
      'Customer credit refund recorded.',
    );
    if (res) {
      setActionReason('');
      onUpdated();
    }
  };

  return (
    <div className="space-y-3">
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}

      {isSuperAdmin && (summary.refundableCredit > 0 || payments.some((p) => p.status === 'RECORDED')) && (
        <div className="flex flex-wrap items-end gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
          <div className="flex-1 min-w-[220px]">
            <FormInput
              label="Super Admin Audit Reason"
              value={actionReason}
              onChange={(e) => setActionReason(e.target.value)}
              placeholder="Required for payment reversal or credit refund"
            />
          </div>
          {summary.refundableCredit > 0 && (
            <Button type="button" size="sm" variant="secondary" disabled={busy} onClick={handleRefundCredit}>
              Refund Credit ₹{summary.refundableCredit.toFixed(2)}
            </Button>
          )}
        </div>
      )}

      {payments.length > 0 && (
        <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl text-xs">
          {visiblePayments.map((tx) => (
            <div key={tx._id} className="px-3 py-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <strong className="text-slate-900">{tx.receiptNumber}</strong> · {tx.kind} · {tx.method}
                {tx.referenceNumber && <span className="text-slate-500"> · Ref: {tx.referenceNumber}</span>}
                {tx.reason && <span className="block text-slate-600">Reason: {tx.reason}</span>}
              </div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900">₹{Number(tx.signedAmount).toFixed(2)}</span>
                <StatusBadge tone={tx.status === 'REVERSED' ? 'danger' : 'info'}>{tx.status}</StatusBadge>
                {isSuperAdmin && tx.status === 'RECORDED' && (tx.kind === 'ADVANCE' || tx.kind === 'PARTIAL' || tx.kind === 'FULL') && (
                  <Button type="button" size="sm" variant="danger" disabled={busy} onClick={() => handleReverse(tx._id)}>
                    Reverse
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      {payments.length > perPage && (
        <PaginationBar
          page={page}
          pages={Math.max(1, Math.ceil(payments.length / perPage))}
          limit={perPage}
          total={payments.length}
          onPageChange={setPage}
          itemLabel="transactions"
        />
      )}
    </div>
  );
}
