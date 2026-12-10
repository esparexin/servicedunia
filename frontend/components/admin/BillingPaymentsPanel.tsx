'use client';

import { useState, type FormEvent } from 'react';
import {
  PAYMENT_METHODS,
  PAYMENT_TYPES,
  ROLES,
  type AdminJobSheetDto,
  type PaymentMethod,
  type PaymentType,
} from '@servicedunia/contracts';
import { adminFinalizeBill, adminRecordPayment } from '@/lib/billing-api';
import { useDeskConfig } from '@/hooks/useDeskConfig';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Card';
import { FormInput, FormSelect } from '@/components/ui/FormField';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { PaymentLedgerSection } from './PaymentLedgerSection';

export function BillingPaymentsPanel({
  token,
  adminRole,
  jobSheet,
  onUpdated,
}: {
  token: string;
  adminRole?: string;
  jobSheet: AdminJobSheetDto;
  onUpdated: () => void;
}) {
  const { bootstrap } = useDeskConfig();
  const { busy, notice, clearNotice, runMutation } = useMutationFeedback();
  const enabledMethods = bootstrap?.config.enabledPaymentMethods || [PAYMENT_METHODS.CASH, PAYMENT_METHODS.UPI];
  const [discountAmount, setDiscountAmount] = useState(String(jobSheet.bill?.discountAmount || 0));
  const [billNotes, setBillNotes] = useState(jobSheet.bill?.notes || '');
  const [method, setMethod] = useState<PaymentMethod>(PAYMENT_METHODS.CASH);
  const [paymentType, setPaymentType] = useState<PaymentType>(PAYMENT_TYPES.FULL);
  const [amount, setAmount] = useState('');
  const [referenceNumber, setReferenceNumber] = useState('');

  const isClosed = Boolean(jobSheet.closedAt || jobSheet.lifecycleStatus === 'CLOSED');
  const isSuperAdmin = adminRole === ROLES.SUPER_ADMIN;
  const summary = jobSheet.paymentSummary || { totalPaid: 0, totalAdvance: 0, totalRefunded: 0, balanceDue: 0, refundableCredit: 0 };
  const payments = jobSheet.payments || [];

  const handleFinalize = async (noRepairPerformed: boolean) => {
    const res = await runMutation(
      () => adminFinalizeBill(token, jobSheet._id, { discountAmount: Number(discountAmount) || 0, notes: billNotes || undefined, noRepairPerformed }),
      noRepairPerformed ? 'Zero-charge free diagnosis bill finalized.' : 'Non-GST customer bill finalized.',
    );
    if (res) onUpdated();
  };

  const handlePay = async (e: FormEvent) => {
    e.preventDefault();
    const res = await runMutation(
      () =>
        adminRecordPayment(token, jobSheet._id, {
          method,
          paymentType: paymentType as 'ADVANCE' | 'PARTIAL' | 'FULL',
          amount: Number(amount) || 0,
          referenceNumber: referenceNumber || undefined,
          idempotencyKey: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}`,
        }),
      'Payment recorded and sequential receipt issued.',
    );
    if (res) {
      setAmount('');
      setReferenceNumber('');
      onUpdated();
    }
  };

  return (
    <SectionCard className="space-y-4 no-print">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-blue-900">Non-GST Billing &amp; Cash/UPI Payments</h2>
          <p className="text-xs text-slate-500">Sequential Non-GST bills &amp; Cash/UPI receipts. Reversals &amp; refunds require Super Admin.</p>
        </div>
        {jobSheet.bill && <StatusBadge tone={summary.balanceDue === 0 ? 'success' : 'warning'}>{jobSheet.bill.billNumber} · {jobSheet.bill.status}</StatusBadge>}
      </div>

      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-xs bg-slate-50 p-3 rounded-xl border border-slate-200">
        <div><span className="text-slate-500 block">Bill Total</span><strong className="text-sm text-slate-900">₹{(jobSheet.bill?.totalAmount ?? 0).toFixed(2)}</strong></div>
        <div><span className="text-slate-500 block">Paid</span><strong className="text-sm text-emerald-700">₹{summary.totalPaid.toFixed(2)}</strong></div>
        <div><span className="text-slate-500 block">Advance</span><strong className="text-sm text-slate-800">₹{summary.totalAdvance.toFixed(2)}</strong></div>
        <div><span className="text-slate-500 block">Balance Due</span><strong className="text-sm text-amber-700">₹{summary.balanceDue.toFixed(2)}</strong></div>
        <div><span className="text-slate-500 block">Customer Credit</span><strong className="text-sm text-[var(--brand-primary)]">₹{summary.refundableCredit.toFixed(2)}</strong></div>
      </div>

      {!isClosed && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end border-t border-slate-100 pt-3">
          <FormInput id="billDiscount" label="Discount (₹)" type="number" min={0} step="0.01" value={discountAmount} onChange={(e) => setDiscountAmount(e.target.value)} />
          <FormInput id="billNotes" label="Bill Note (Optional)" value={billNotes} onChange={(e) => setBillNotes(e.target.value)} placeholder="Non-GST customer note" />
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="primary" disabled={busy} onClick={() => handleFinalize(false)}>Finalize Bill</Button>
            <Button type="button" size="sm" variant="secondary" disabled={busy} onClick={() => handleFinalize(true)}>Zero-Charge Bill</Button>
          </div>
        </div>
      )}

      {!isClosed && (
        <form onSubmit={handlePay} className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end border-t border-slate-100 pt-3">
          <FormSelect id="payMethod" label="Method" required value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
            {enabledMethods.map((m) => (
              <option key={m} value={m}>{m === PAYMENT_METHODS.UPI ? 'UPI' : 'Cash'}</option>
            ))}
          </FormSelect>
          <FormSelect id="payType" label="Type" required value={paymentType} onChange={(e) => setPaymentType(e.target.value as PaymentType)}>
            <option value={PAYMENT_TYPES.ADVANCE}>Advance</option>
            <option value={PAYMENT_TYPES.PARTIAL}>Partial</option>
            <option value={PAYMENT_TYPES.FULL}>Full</option>
          </FormSelect>
          <FormInput id="payAmt" label="Amount (₹)" type="number" min={0.01} step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} />
          <FormInput id="payRef" label="UPI / Receipt Ref" value={referenceNumber} onChange={(e) => setReferenceNumber(e.target.value)} placeholder="UPI UTR or Ref" />
          <Button type="submit" variant="accent" disabled={busy}>{busy ? 'Saving...' : 'Record Payment'}</Button>
        </form>
      )}

      <PaymentLedgerSection
        token={token}
        jobSheetId={jobSheet._id}
        isSuperAdmin={isSuperAdmin}
        summary={summary}
        payments={payments}
        method={method}
        referenceNumber={referenceNumber}
        onUpdated={onUpdated}
      />
    </SectionCard>
  );
}
