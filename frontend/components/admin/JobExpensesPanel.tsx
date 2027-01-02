'use client';

import { useState, type FormEvent } from 'react';
import { PERMISSIONS, type AdminJobSheetDto } from '@servicedunia/contracts';
import { adminAddJobExpense, adminRemoveJobExpense } from '@/lib/billing-api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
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
  const { can } = useAdminAuth();
  const canManage = can(PERMISSIONS.DESK_EXPENSES_MANAGE);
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
    <SectionCard className="space-y-3 border-[var(--brand-warning-border)] bg-[var(--brand-warning-bg)]/40 no-print">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold text-[var(--brand-warning)]">Purchase Expenses (Internal)</h2>
        <span className="text-xs font-bold text-[var(--brand-warning)]">Spend: ₹{totalSpend.toFixed(2)}</span>
      </div>

      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}

      {expenses.length > 0 && (
        <div className="divide-y divide-[var(--brand-border)] rounded-lg border border-[var(--brand-warning-border)] bg-[var(--brand-surface)] text-sm">
          {expenses.map((item) => (
            <div key={item._id} className="px-3 py-2 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold text-[var(--brand-text)] truncate">{item.partDescription} (x{item.quantity})</p>
                {item.purchaseReference && <p className="text-xs text-[var(--brand-muted)]">Ref: {item.purchaseReference}</p>}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-bold text-[var(--brand-text)]">₹{Number(item.actualPurchaseCost).toFixed(2)}</span>
                {!isClosed && canManage && (
                  <Button type="button" size="sm" variant="danger" onClick={() => setPendingDelete({ id: item._id, label: item.partDescription })} disabled={busy}>
                    Remove
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {!isClosed && canManage && (
        <form onSubmit={handleAdd} className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
          <div className="col-span-2">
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
          <div className="col-span-2 sm:col-span-3">
            <FormInput
              id="expRef" label="Supplier / Purchase Ref (Optional)" error={fieldErrors.purchaseReference} value={purchaseReference}
              onChange={(e) => { clearFieldError('purchaseReference'); setPurchaseReference(e.target.value); }} placeholder="Cash memo or local bill number"
            />
          </div>
          <div className="col-span-2 sm:col-span-1 flex items-end">
            <Button size="sm" type="submit" variant="secondary" loading={busy} className="w-full">Add Expense</Button>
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
