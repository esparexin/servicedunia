'use client';

import { useState } from 'react';
import { PERMISSIONS, type AdminJobSheetDto, type EstimateLineItemInput } from '@servicedunia/contracts';
import { adminResendJobSheetApproval, adminSendJobSheetApproval, adminUpdateJobSheetEstimate } from '@/lib/operations-api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Card';
import { FormInput, FormSelect, FormTextarea } from '@/components/ui/FormField';
import { ConfirmDialog } from '@/components/ui/ModalDialog';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function EstimateEditorPanel({
  token, jobSheet, onUpdated,
}: {
  token: string;
  jobSheet: AdminJobSheetDto;
  onUpdated: () => void;
}) {
  const { can } = useAdminAuth();
  const canReadNotes = can(PERMISSIONS.DESK_JOBSHEETS_NOTES_READ);
  const latest = jobSheet.currentEstimate;
  const [diagnosis, setDiagnosis] = useState(latest?.diagnosis || '');
  const [proposedRepair, setProposedRepair] = useState(latest?.proposedRepair || '');
  const [internalNotes, setInternalNotes] = useState(jobSheet.internalNotes || '');
  const [lineItems, setLineItems] = useState<EstimateLineItemInput[]>(
    latest?.lineItems?.map((i) => ({ label: i.label, chargeType: i.chargeType, quantity: i.quantity, unitAmount: i.unitAmount })) || [
      { label: 'Service Charge', chargeType: 'SERVICE', quantity: 1, unitAmount: 0 },
    ],
  );
  const [confirmApproval, setConfirmApproval] = useState<boolean | null>(null);
  const { busy, notice, fieldErrors, clearFieldError, clearNotice, runMutation } = useMutationFeedback();
  const isDirty = diagnosis !== (latest?.diagnosis || '') || proposedRepair !== (latest?.proposedRepair || '') || internalNotes !== (jobSheet.internalNotes || '');
  useUnsavedChangesGuard(isDirty);

  const estimatedTotal = lineItems.reduce((sum, item) => sum + Number(item.quantity || 0) * Number(item.unitAmount || 0), 0);

  const handleSaveEstimate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await runMutation(
      () => adminUpdateJobSheetEstimate(token, jobSheet._id, { diagnosis, proposedRepair, internalNotes, lineItems }),
      'Saved new immutable estimate version.',
    );
    if (res) onUpdated();
  };

  const executeApprovalDispatch = async () => {
    if (confirmApproval === null) return;
    const isResend = confirmApproval;
    const res = await runMutation(
      () => (isResend ? adminResendJobSheetApproval(token, jobSheet._id) : adminSendJobSheetApproval(token, jobSheet._id)),
      isResend ? 'Fresh approval request generated and queued.' : 'Repair approval request generated and queued.',
    );
    setConfirmApproval(null);
    if (res) onUpdated();
  };

  const approvalStatus = jobSheet.latestApproval?.status || 'NOT_REQUESTED';

  return (
    <SectionCard className="space-y-4 no-print">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-bold text-[var(--brand-primary)]">Estimate &amp; Approval</h2>
          <span className="text-xs font-semibold text-[var(--brand-muted)]">v{jobSheet.currentEstimateVersion || 0}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone={approvalStatus === 'APPROVED' ? 'success' : approvalStatus === 'REJECTED' ? 'danger' : 'info'}>{approvalStatus}</StatusBadge>
          {jobSheet.currentEstimateVersion > 0 && approvalStatus !== 'APPROVED' && (
            <Button
              size="sm"
              variant="accent"
              loading={busy}
              onClick={() => setConfirmApproval(approvalStatus === 'REJECTED' || approvalStatus === 'PENDING' || approvalStatus === 'EXPIRED')}
            >
              {approvalStatus === 'NOT_REQUESTED' ? 'Send Approval' : 'Resend Approval'}
            </Button>
          )}
        </div>
      </div>

      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}

      <form onSubmit={handleSaveEstimate} className="space-y-3.5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <FormTextarea label="Customer-Visible Diagnosis" required rows={2} error={fieldErrors.diagnosis} value={diagnosis} onChange={(e) => { clearFieldError('diagnosis'); setDiagnosis(e.target.value); }} />
          <FormTextarea label="Proposed Repair Activities" required rows={2} error={fieldErrors.proposedRepair} value={proposedRepair} onChange={(e) => { clearFieldError('proposedRepair'); setProposedRepair(e.target.value); }} />
        </div>
        {canReadNotes && (
          <FormTextarea label="Internal Technician Notes (Private)" rows={2} error={fieldErrors.internalNotes} value={internalNotes} onChange={(e) => setInternalNotes(e.target.value)} />
        )}

        <div className="pt-3 border-t border-[var(--brand-border)] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase text-[var(--brand-primary)]">Line Items</p>
            <Button size="sm" variant="outline" onClick={() => setLineItems((prev) => [...prev, { label: '', chargeType: 'SPARE_PART', quantity: 1, unitAmount: 0 }])}>
              + Add Item
            </Button>
          </div>
          <div className="divide-y divide-[var(--brand-border-subtle)]">
            {lineItems.map((item, idx) => (
              <div key={idx} className="py-2 grid grid-cols-2 sm:grid-cols-12 gap-2 items-end">
                <div className="col-span-2 sm:col-span-5"><FormInput label="Description" required value={item.label} onChange={(e) => setLineItems((rows) => rows.map((r, i) => (i === idx ? { ...r, label: e.target.value } : r)))} /></div>
                <div className="col-span-2 sm:col-span-3">
                  <FormSelect label="Type" value={item.chargeType} onChange={(e) => setLineItems((rows) => rows.map((r, i) => (i === idx ? { ...r, chargeType: e.target.value as 'SERVICE' | 'SPARE_PART' } : r)))}>
                    <option value="SERVICE">Service Charge</option>
                    <option value="SPARE_PART">Spare Part</option>
                  </FormSelect>
                </div>
                <div className="sm:col-span-2">
                  <FormInput
                    label="Qty" type="number" min={1} required value={item.quantity}
                    onChange={(e) => setLineItems((rows) => rows.map((r, i) => (i === idx ? { ...r, quantity: Number(e.target.value) } : r)))}
                  />
                </div>
                <div className="sm:col-span-2">
                  <FormInput
                    label="Unit ₹" type="number" min={0} required value={item.unitAmount}
                    onChange={(e) => setLineItems((rows) => rows.map((r, i) => (i === idx ? { ...r, unitAmount: Number(e.target.value) } : r)))}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--brand-border-subtle)]">
            <p className="font-bold text-sm text-[var(--brand-primary)]">Total: ₹{estimatedTotal.toFixed(2)}</p>
            <Button size="sm" type="submit" loading={busy}>Save Estimate v{(jobSheet.currentEstimateVersion || 0) + 1}</Button>
          </div>
        </div>
      </form>

      <ConfirmDialog
        open={confirmApproval !== null}
        title={confirmApproval ? 'Resend Approval Email' : 'Send Approval Request Email'}
        message={`Email Estimate v${jobSheet.currentEstimateVersion} to the customer with single-use Approve/Reject links (72h validity)?`}
        confirmLabel={confirmApproval ? 'Resend Request' : 'Send Request'}
        danger={false}
        loading={busy}
        onConfirm={executeApprovalDispatch}
        onCancel={() => setConfirmApproval(null)}
      />
    </SectionCard>
  );
}
