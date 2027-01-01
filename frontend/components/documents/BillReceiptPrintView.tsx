import type { AdminJobSheetDto } from '@servicedunia/contracts';
import { resolveBusinessSettings } from '@servicedunia/contracts';
import { BrandLogo } from '@/components/ui/BrandLogo';

export function BillReceiptPrintView({ jobSheet }: { jobSheet: AdminJobSheetDto }) {
  const bill = jobSheet.bill;
  const payments = jobSheet.payments || [];
  const summary = jobSheet.paymentSummary;
  if (!bill && payments.length === 0 && !jobSheet.warranty?.applicable) return null;

  const biz = resolveBusinessSettings();

  return (
    <section aria-label="Printable Non-GST Bill and Receipts" className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-3">
        <div className="space-y-1">
          <BrandLogo size="sm" />
          <h2 className="text-lg font-extrabold text-[var(--brand-primary)]">Customer Bill &amp; Receipts</h2>
          <p className="text-xs text-slate-600">{biz.address.street}, {biz.address.city}, {biz.address.state} · {biz.phoneDisplay}</p>
        </div>
        <div className="text-right text-xs text-slate-700">
          <p className="font-bold text-slate-900">Job Sheet: {jobSheet.jobNumber}</p>
          {bill && <p className="font-bold text-[var(--brand-primary)]">Bill No: {bill.billNumber}</p>}
          {bill && <p>Date: {new Date(bill.finalizedAt).toLocaleDateString('en-IN')}</p>}
        </div>
      </div>

      {bill && (
        <div className="space-y-3 text-sm">
          <p className="text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5">
            {bill.nonGstNotice}
          </p>
          {bill.lineItems.length > 0 ? (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {bill.lineItems.map((item, idx) => (
                <div key={idx} className="px-3 py-2 flex justify-between gap-2">
                  <span>{item.label} (x{item.quantity})</span>
                  <span className="font-semibold">₹{item.lineTotal.toFixed(2)}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-600">Free diagnosis / no repair performed — Zero charge.</p>
          )}
          <div className="flex flex-wrap justify-between gap-2 border-t border-slate-200 pt-2 text-sm">
            <span>Subtotal: ₹{bill.subtotal.toFixed(2)} · Discount: ₹{bill.discountAmount.toFixed(2)}</span>
            <strong className="text-base text-[var(--brand-primary)]">Net Non-GST Total: ₹{bill.totalAmount.toFixed(2)}</strong>
          </div>
        </div>
      )}

      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs bg-slate-50 rounded-xl p-3 border border-slate-100">
          <div><span className="text-slate-500 block">Paid</span><strong>₹{summary.totalPaid.toFixed(2)}</strong></div>
          <div><span className="text-slate-500 block">Refunded</span><strong>₹{summary.totalRefunded.toFixed(2)}</strong></div>
          <div><span className="text-slate-500 block">Balance Due</span><strong>₹{summary.balanceDue.toFixed(2)}</strong></div>
          <div><span className="text-slate-500 block">Refundable Credit</span><strong>₹{summary.refundableCredit.toFixed(2)}</strong></div>
        </div>
      )}

      {payments.length > 0 && (
        <div className="space-y-1 text-xs">
          <p className="font-bold uppercase tracking-wider text-slate-500">Payment Receipts</p>
          {payments.map((tx) => (
            <div key={tx._id} className="flex justify-between border-b border-slate-100 py-1">
              <span>{tx.receiptNumber} · {tx.kind} ({tx.method}) {tx.referenceNumber ? `· ${tx.referenceNumber}` : ''}</span>
              <span className="font-semibold">₹{Number(tx.signedAmount).toFixed(2)} [{tx.status}]</span>
            </div>
          ))}
        </div>
      )}

      {jobSheet.warranty?.applicable && (
        <div className="border-t border-slate-200 pt-3 text-xs space-y-1 text-slate-700">
          <p className="font-bold text-[var(--brand-primary)]">Repair Warranty ({jobSheet.warranty.durationDays || 0} days)</p>
          {jobSheet.warranty.coveredScope && <p><strong>Covered:</strong> {jobSheet.warranty.coveredScope}</p>}
          {jobSheet.warranty.exclusions && <p><strong>Exclusions:</strong> {jobSheet.warranty.exclusions}</p>}
        </div>
      )}
    </section>
  );
}
