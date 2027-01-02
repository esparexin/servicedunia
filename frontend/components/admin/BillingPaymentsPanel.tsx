'use client';

import { useState, type FormEvent } from 'react';
import {
  PAYMENT_METHODS,
  PAYMENT_TYPES,
  PERMISSIONS,
  type AdminJobSheetDto,
  type PaymentMethod,
  type PaymentType,
} from '@servicedunia/contracts';
import { adminFinalizeBill, adminRecordPayment } from '@/lib/billing-api';
import { AppApiError } from '@/lib/http-client';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useDeskConfig } from '@/hooks/useDeskConfig';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Card';
import { FormInput, FormSelect } from '@/components/ui/FormField';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { PaymentLedgerSection } from './PaymentLedgerSection';

const nextKey = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `pay-${Date.now()}`);

export function BillingPaymentsPanel({
  token, jobSheet, onUpdated,
}: {
  token: string;
  jobSheet: AdminJobSheetDto;
  onUpdated: () => void;
}) {
  const { can } = useAdminAuth();
  const { bootstrap } = useDeskConfig();
  const canManage = can(PERMISSIONS.DESK_BILLING_MANAGE);
  const canReverse = can(PERMISSIONS.DESK_BILLING_REVERSE);
  const { busy, notice, fieldErrors, setNotice, clearNotice, clearFieldError, runMutation } = useMutationFeedback();
  const enabledMethods = bootstrap?.config.enabledPaymentMethods || [PAYMENT_METHODS.CASH, PAYMENT_METHODS.UPI];
  const [discountAmount, setDiscountAmount] = useState(String(jobSheet.bill?.discountAmount || 0));
  const [billNotes, setBillNotes] = useState(jobSheet.bill?.notes || '');
  const [method, setMethod] = useState<PaymentMethod>(PAYMENT_METHODS.CASH);
  const [paymentType, setPaymentType] = useState<PaymentType>(PAYMENT_TYPES.FULL);
  const [amount, setAmount] = useState('');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [paymentKey, setPaymentKey] = useState<string>(() => nextKey());
  const [uncertainOutcome, setUncertainOutcome] = useState(false);

  const isClosed = Boolean(jobSheet.closedAt || jobSheet.lifecycleStatus === 'CLOSED');
  const summary = jobSheet.paymentSummary || { totalPaid: 0, totalAdvance: 0, totalRefunded: 0, balanceDue: 0, refundableCredit: 0 };
  const payments = jobSheet.payments || [];

  const resetAttempt = () => {
    setPaymentKey(nextKey());
    setUncertainOutcome(false);
  };

  const handleFinalize = async (noRepairPerformed: boolean) => {
    const res = await runMutation(
      () => adminFinalizeBill(token, jobSheet._id, { discountAmount: Number(discountAmount) || 0, notes: billNotes || undefined, noRepairPerformed }),
      noRepairPerformed ? 'Zero-charge free diagnosis bill finalized.' : 'Non-GST customer bill finalized.',
    );
    if (res) onUpdated();
  };

  const handlePay = async (e: FormEvent) => {
    e.preventDefault();
    const res = await runMutation(async () => {
      try {
        return await adminRecordPayment(token, jobSheet._id, {
          method,
          paymentType: paymentType as 'ADVANCE' | 'PARTIAL' | 'FULL',
          amount: Number(amount) || 0,
          referenceNumber: referenceNumber || undefined,
          idempotencyKey: paymentKey,
        });
      } catch (err: unknown) {
        if (err instanceof AppApiError && err.retryable) {
          setUncertainOutcome(true);
          onUpdated();
          throw new AppApiError({
            ...err,
            message: 'Payment confirmation was interrupted. Server ledger refreshed — verify receipts below before retrying.',
          });
        }
        throw err;
      }
    }, 'Payment recorded and sequential receipt issued.');
    if (res) { setAmount(''); setReferenceNumber(''); resetAttempt(); onUpdated(); }
  };

  return (
    <SectionCard className="space-y-3.5 no-print">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold text-[var(--brand-primary)]">Billing &amp; Payments (Non-GST)</h2>
        {jobSheet.bill && <StatusBadge tone={summary.balanceDue === 0 ? 'success' : 'warning'}>{jobSheet.bill.billNumber} · {jobSheet.bill.status}</StatusBadge>}
      </div>

      {uncertainOutcome && (
        <StateBanner
          tone="warning"
          message="Previous payment outcome was uncertain. Check the receipt list below; retrying keeps the same idempotency key."
          action={<Button size="sm" variant="ghost" onClick={() => { resetAttempt(); setNotice(null); }}>Start New Payment</Button>}
        />
      )}
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-xs bg-[var(--brand-surface-subtle)] p-2.5 rounded-lg border border-[var(--brand-border)]">
        <div><span className="text-[var(--brand-muted)] block">Bill Total</span><strong className="text-sm text-[var(--brand-text)]">₹{(jobSheet.bill?.totalAmount ?? 0).toFixed(2)}</strong></div>
        <div><span className="text-[var(--brand-muted)] block">Paid</span><strong className="text-sm text-[var(--brand-success)]">₹{summary.totalPaid.toFixed(2)}</strong></div>
        <div><span className="text-[var(--brand-muted)] block">Advance</span><strong className="text-sm text-[var(--brand-text)]">₹{summary.totalAdvance.toFixed(2)}</strong></div>
        <div><span className="text-[var(--brand-muted)] block">Balance Due</span><strong className="text-sm text-[var(--brand-warning)]">₹{summary.balanceDue.toFixed(2)}</strong></div>
        <div><span className="text-[var(--brand-muted)] block">Customer Credit</span><strong className="text-sm text-[var(--brand-primary)]">₹{summary.refundableCredit.toFixed(2)}</strong></div>
      </div>

      {!isClosed && canManage && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end border-t border-[var(--brand-border-subtle)] pt-3">
          <FormInput id="billDiscount" label="Discount (₹)" type="number" min={0} step="0.01" error={fieldErrors.discountAmount} value={discountAmount} onChange={(e) => { clearFieldError('discountAmount'); setDiscountAmount(e.target.value); }} />
          <FormInput id="billNotes" label="Bill Note (Optional)" error={fieldErrors.notes} value={billNotes} onChange={(e) => { clearFieldError('notes'); setBillNotes(e.target.value); }} placeholder="Non-GST customer note" />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" type="button" variant="primary" loading={busy} onClick={() => handleFinalize(false)}>Finalize Bill</Button>
            <Button size="sm" type="button" variant="outline" loading={busy} onClick={() => handleFinalize(true)}>Zero-Charge</Button>
          </div>
        </div>
      )}

      {!isClosed && canManage && (
        <form onSubmit={handlePay} className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 items-end border-t border-[var(--brand-border-subtle)] pt-3">
          <FormSelect id="payMethod" label="Method" required value={method} onChange={(e) => { setMethod(e.target.value as PaymentMethod); resetAttempt(); }}>
            {enabledMethods.map((m) => <option key={m} value={m}>{m === PAYMENT_METHODS.UPI ? 'UPI' : 'Cash'}</option>)}
          </FormSelect>
          <FormSelect id="payType" label="Type" required value={paymentType} onChange={(e) => { setPaymentType(e.target.value as PaymentType); resetAttempt(); }}>
            <option value={PAYMENT_TYPES.ADVANCE}>Advance</option>
            <option value={PAYMENT_TYPES.PARTIAL}>Partial</option>
            <option value={PAYMENT_TYPES.FULL}>Full</option>
          </FormSelect>
          <FormInput id="payAmt" label="Amount (₹)" type="number" min={0.01} step="0.01" required error={fieldErrors.amount} value={amount} onChange={(e) => { clearFieldError('amount'); setAmount(e.target.value); resetAttempt(); }} />
          <FormInput id="payRef" label="UPI / Receipt Ref" error={fieldErrors.referenceNumber} value={referenceNumber} onChange={(e) => { clearFieldError('referenceNumber'); setReferenceNumber(e.target.value); }} placeholder="UPI UTR or Ref" />
          <Button size="sm" type="submit" variant="accent" loading={busy} className="col-span-2 sm:col-span-1">Record Payment</Button>
        </form>
      )}

      <PaymentLedgerSection token={token} jobSheetId={jobSheet._id} isSuperAdmin={canReverse} summary={summary} payments={payments} method={method} referenceNumber={referenceNumber} onUpdated={onUpdated} />
    </SectionCard>
  );
}
