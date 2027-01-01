'use client';

import { useState, type FormEvent } from 'react';
import type { AdminJobSheetDto } from '@servicedunia/contracts';
import { adminAddJobExpense, adminRemoveJobExpense } from '@/lib/billing-api';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Card';
import { FormInput } from '@/components/ui/FormField';
import { ConfirmDialog } from '@/components/ui/ModalDialog';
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
  const { busy, notice, fieldErrors, clearFieldError, clearNotice, runMutation } = useMutationFeedback();
  const [partDescription, setPartDescription] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [actualPurchaseCost, setActualPurchaseCost] = useState('');
  const [purchaseReference, setPurchaseReference] = useState('');
  const [pendingDelete, setPendingDelete] = useState<{ id: string; label: string } | null>(null);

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

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    const res = await runMutation(() => adminRemoveJobExpense(token, jobSheet._id, pendingDelete.id), 'Expense entry removed.');
    setPendingDelete(null);
    if (res) onUpdated();
  };

  return (
    <SectionCard className="space-y-4 border-[var(--brand-warning-border)] bg-[var(--brand-warning-bg)]/40 no-print">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-[var(--brand-warning)]">Spare-Parts Purchase Expenses (Internal Only)</h2>
          <p className="text-xs text-[var(--brand-muted)]">Private purchase tracking — never shown to customers or printed on customer documents.</p>
        </div>
        <span className="text-sm font-extrabold text-[var(--brand-warning)]">Recorded Spend: ₹{totalSpend.toFixed(2)}</span>
      </div>

      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}

      {expenses.length > 0 && (
        <div className="divide-y divide-[var(--brand-border)] rounded-xl border border-[var(--brand-warning-border)] bg-[var(--brand-surface)] text-sm">
          {expenses.map((item) => (
            <div key={item._id} className="px-3 py-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-semibold text-slate-900">{item.partDescription} (x{item.quantity})</p>
                {item.purchaseReference && <p className="text-xs text-slate-500">Ref: {item.purchaseReference}</p>}
              </div>
              <div className="flex items-center gap-3">
                <span className="font-bold text-slate-900">₹{Number(item.actualPurchaseCost).toFixed(2)}</span>
                {!isClosed && (
                  <Button type="button" size="sm" variant="danger" onClick={() => setPendingDelete({ id: item._id, label: item.partDescription })} disabled={busy}>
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
            <FormInput
              id="expPart" label="Part Description" required error={fieldErrors.partDescription} value={partDescription}
              onChange={(e) => { clearFieldError('partDescription'); setPartDescription(e.target.value); }} placeholder="e.g., 15.6 FHD eDP Panel"
            />
          </div>
          <FormInput id="expQty" label="Qty" type="number" min={1} max={100} required error={fieldErrors.quantity} value={quantity} onChange={(e) => { clearFieldError('quantity'); setQuantity(e.target.value); }} />
          <FormInput
            id="expCost" label="Purchase Cost (₹)" type="number" min={0} step="0.01" required error={fieldErrors.actualPurchaseCost}
            value={actualPurchaseCost} onChange={(e) => { clearFieldError('actualPurchaseCost'); setActualPurchaseCost(e.target.value); }}
          />
          <div className="sm:col-span-3">
            <FormInput
              id="expRef" label="Supplier / Purchase Ref (Optional)" error={fieldErrors.purchaseReference} value={purchaseReference}
              onChange={(e) => { clearFieldError('purchaseReference'); setPurchaseReference(e.target.value); }} placeholder="Cash memo or local bill number"
            />
          </div>
          <div className="flex items-end">
            <Button type="submit" variant="secondary" loading={busy} className="w-full">Add Expense</Button>
          </div>
        </form>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Remove Expense Entry"
        message={`Remove internal expense "${pendingDelete?.label || ''}"?`}
        confirmLabel="Remove"
        danger
        loading={busy}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </SectionCard>
  );
}
