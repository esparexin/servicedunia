'use client';

import { useState, type FormEvent } from 'react';
import type { AdminJobSheetDto } from '@servicedunia/contracts';
import { adminAddJobExpense, adminRemoveJobExpense } from '@/lib/billing-api';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Card';
import { FormInput } from '@/components/ui/FormField';
import { StateBanner } from '@/components/ui/StateBanner';

export function JobExpensesPanel({
  token,
  jobSheet,
  onUpdated,
}: {
  token: string;
  jobSheet: AdminJobSheetDto;
  onUpdated: () => void;
}) {
  const { busy, notice, clearNotice, runMutation } = useMutationFeedback();
  const [partDescription, setPartDescription] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [actualPurchaseCost, setActualPurchaseCost] = useState('');
  const [purchaseReference, setPurchaseReference] = useState('');

  const isClosed = Boolean(jobSheet.closedAt || jobSheet.lifecycleStatus === 'CLOSED');
  const expenses = jobSheet.expenses || [];
  const totalSpend = expenses.reduce((sum, item) => sum + Number(item.actualPurchaseCost || 0), 0);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    const res = await runMutation(
      () =>
        adminAddJobExpense(token, jobSheet._id, {
          partDescription,
          quantity: Number(quantity) || 1,
          actualPurchaseCost: Number(actualPurchaseCost) || 0,
          purchaseReference: purchaseReference || undefined,
        }),
      'Spare-parts purchase expense recorded (private).',
    );
    if (res) {
      setPartDescription('');
      setQuantity('1');
      setActualPurchaseCost('');
      setPurchaseReference('');
      onUpdated();
    }
  };

  const handleDelete = async (expenseId: string) => {
    const res = await runMutation(() => adminRemoveJobExpense(token, jobSheet._id, expenseId), 'Expense entry removed.');
    if (res) onUpdated();
  };

  return (
    <SectionCard className="space-y-4 border-amber-200 bg-amber-50/20 no-print">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-amber-900">Spare-Parts Purchase Expenses (Internal Only)</h2>
          <p className="text-xs text-slate-600">Private purchase tracking — never shown to customers or printed on customer documents.</p>
        </div>
        <span className="text-sm font-extrabold text-amber-900">Recorded Spend: ₹{totalSpend.toFixed(2)}</span>
      </div>

      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}

      {expenses.length > 0 && (
        <div className="divide-y divide-amber-100 rounded-xl border border-amber-200 bg-white text-sm">
          {expenses.map((item) => (
            <div key={item._id} className="px-3 py-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-semibold text-slate-900">{item.partDescription} (x{item.quantity})</p>
                {item.purchaseReference && <p className="text-xs text-slate-500">Ref: {item.purchaseReference}</p>}
              </div>
              <div className="flex items-center gap-3">
                <span className="font-bold text-slate-900">₹{Number(item.actualPurchaseCost).toFixed(2)}</span>
                {!isClosed && (
                  <Button type="button" size="sm" variant="danger" onClick={() => handleDelete(item._id)} disabled={busy}>
                    Remove
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {!isClosed && (
        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-1">
          <div className="sm:col-span-2">
            <FormInput id="expPart" label="Part Description" required value={partDescription} onChange={(e) => setPartDescription(e.target.value)} placeholder="e.g., 15.6 FHD eDP Panel" />
          </div>
          <FormInput id="expQty" label="Qty" type="number" min={1} max={100} required value={quantity} onChange={(e) => setQuantity(e.target.value)} />
          <FormInput id="expCost" label="Purchase Cost (₹)" type="number" min={0} step="0.01" required value={actualPurchaseCost} onChange={(e) => setActualPurchaseCost(e.target.value)} />
          <div className="sm:col-span-3">
            <FormInput id="expRef" label="Supplier / Purchase Ref (Optional)" value={purchaseReference} onChange={(e) => setPurchaseReference(e.target.value)} placeholder="Cash memo or local bill number" />
          </div>
          <div className="flex items-end">
            <Button type="submit" variant="secondary" disabled={busy} className="w-full">
              {busy ? 'Saving...' : 'Add Expense'}
            </Button>
          </div>
        </form>
      )}
    </SectionCard>
  );
}
