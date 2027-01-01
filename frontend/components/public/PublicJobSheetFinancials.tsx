'use client';

import type { PublicJobSheetDto } from '@servicedunia/contracts';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function PublicJobSheetFinancials({ jobSheet }: { jobSheet: PublicJobSheetDto }) {
  const { bill, paymentSummary, payments, warranty } = jobSheet;
  const hasFinancials = Boolean(bill || (payments && payments.length > 0) || warranty?.applicable);

  if (!hasFinancials) return null;

  return (
    <div className="space-y-4">
      {bill && (
        <SectionCard className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">Customer Bill — {bill.billNumber}</h2>
              <p className="text-xs text-slate-600">{bill.nonGstNotice}</p>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge tone={bill.status === 'PAID' ? 'success' : 'warning'}>{bill.status}</StatusBadge>
              <Button type="button" size="sm" variant="secondary" className="no-print" onClick={() => window.print()}>
                Print Bill
              </Button>
            </div>
          </div>

          {bill.lineItems.length > 0 ? (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl text-sm">
              {bill.lineItems.map((item, idx) => (
                <div key={idx} className="px-3 py-2 flex justify-between gap-2">
                  <span>{item.label} (x{item.quantity})</span>
                  <span className="font-semibold">₹{item.lineTotal.toFixed(2)}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-600">Free diagnosis / no repair performed — ₹0.00</p>
          )}

          <div className="flex flex-wrap justify-between gap-2 text-sm border-t border-slate-100 pt-2">
            <span className="text-slate-600">Discount: ₹{bill.discountAmount.toFixed(2)}</span>
            <strong className="text-lg font-extrabold text-slate-900">Total: ₹{bill.totalAmount.toFixed(2)}</strong>
          </div>
        </SectionCard>
      )}

      {paymentSummary && (paymentSummary.totalPaid > 0 || paymentSummary.balanceDue > 0 || paymentSummary.refundableCredit > 0) && (
        <SectionCard className="space-y-3">
          <h2 className="text-base font-bold text-slate-900">Payment Summary &amp; Receipts</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs bg-[var(--brand-surface-subtle)] rounded-lg p-3 border border-[var(--brand-border)]">
            <div><span className="text-[var(--brand-muted)] block">Paid</span><strong>₹{paymentSummary.totalPaid.toFixed(2)}</strong></div>
            <div><span className="text-[var(--brand-muted)] block">Balance Due</span><strong className="text-[var(--brand-warning)]">₹{paymentSummary.balanceDue.toFixed(2)}</strong></div>
            <div><span className="text-[var(--brand-muted)] block">Refunded</span><strong>₹{paymentSummary.totalRefunded.toFixed(2)}</strong></div>
            <div><span className="text-[var(--brand-muted)] block">Customer Credit</span><strong className="text-[var(--brand-primary)]">₹{paymentSummary.refundableCredit.toFixed(2)}</strong></div>
          </div>
          {payments && payments.length > 0 && (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl text-xs">
              {payments.map((tx) => (
                <div key={tx._id} className="px-3 py-2 flex flex-wrap justify-between gap-2">
                  <span>{tx.receiptNumber} · {tx.kind} · {tx.method}{tx.referenceNumber ? ` (${tx.referenceNumber})` : ''}</span>
                  <span className="font-bold">₹{Number(tx.signedAmount).toFixed(2)} ({tx.status})</span>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      )}

      {warranty?.applicable && (
        <SectionCard className="space-y-2 border-[var(--brand-success-border)] bg-[var(--brand-success-bg)]/40 text-sm">
          <h2 className="text-base font-bold text-[var(--brand-success)]">Repair-Specific Warranty ({warranty.durationDays || 0} Days)</h2>
          {warranty.expiresAt && <p className="text-xs text-slate-600">Valid until: {new Date(warranty.expiresAt).toLocaleDateString('en-IN')}</p>}
          {warranty.coveredScope && <p><strong>Covered Scope:</strong> {warranty.coveredScope}</p>}
          {warranty.terms && <p className="text-xs text-slate-700"><strong>Terms:</strong> {warranty.terms}</p>}
          {warranty.exclusions && <p className="text-xs text-slate-700"><strong>Exclusions:</strong> {warranty.exclusions}</p>}
        </SectionCard>
      )}
    </div>
  );
}
