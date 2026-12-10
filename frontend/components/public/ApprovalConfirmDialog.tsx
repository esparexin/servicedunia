'use client';

import type { ApprovalDecision, EstimateVersionDto } from '@servicedunia/contracts';
import { Button } from '@/components/ui/Button';
import { ModalDialog } from '@/components/ui/ModalDialog';

export function ApprovalConfirmDialog({
  open,
  decision,
  jobNumber,
  estimate,
  busy,
  error,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  decision: ApprovalDecision | null;
  jobNumber: string;
  estimate: EstimateVersionDto | null;
  busy: boolean;
  error: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!decision || !estimate) return null;
  const isApprove = decision === 'APPROVED';

  return (
    <ModalDialog
      open={open}
      onClose={onCancel}
      title={isApprove ? 'Confirm Repair Approval' : 'Confirm Repair Rejection'}
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4 text-sm text-slate-700">
        <p>
          You are about to submit <strong>{isApprove ? 'APPROVAL' : 'REJECTION'}</strong> for Job Sheet{' '}
          <strong>{jobNumber}</strong> (Estimate v{estimate.version}).
        </p>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1">
          <p><strong>Proposed Repair:</strong> {estimate.proposedRepair}</p>
          <p className="text-base font-extrabold text-blue-900">
            Total Estimated Amount: ₹{estimate.totalEstimatedAmount.toFixed(2)}
          </p>
        </div>

        <p className="text-xs text-slate-600">
          {isApprove
            ? 'By confirming, you authorize ServiceDunia to proceed with this approved repair scope and estimated charges.'
            : 'If you reject this estimate, ServiceDunia will pause repair work and contact you regarding return or a revised option.'}
        </p>

        {error && (
          <p role="alert" className="text-xs font-bold text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
            {error}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-3 pt-2">
          <Button variant="ghost" onClick={onCancel} disabled={busy}>Go Back</Button>
          <Button variant={isApprove ? 'accent' : 'danger'} loading={busy} onClick={onConfirm}>
            {isApprove ? 'Confirm Repair Approval' : 'Confirm Rejection'}
          </Button>
        </div>
      </div>
    </ModalDialog>
  );
}
