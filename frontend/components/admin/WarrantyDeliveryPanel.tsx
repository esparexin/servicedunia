'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { PERMISSIONS, type AdminJobSheetDto } from '@servicedunia/contracts';
import { adminCreateRepeatJobSheet, adminDeliverJobSheet, adminSaveWarranty } from '@/lib/billing-api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useDeskConfig } from '@/hooks/useDeskConfig';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Card';
import { FormInput } from '@/components/ui/FormField';
import { ConfirmDialog } from '@/components/ui/ModalDialog';
import { StateBanner } from '@/components/ui/StateBanner';

export function WarrantyDeliveryPanel({
  token, jobSheet, onUpdated,
}: {
  token: string;
  jobSheet: AdminJobSheetDto;
  onUpdated: () => void;
}) {
  const { can } = useAdminAuth();
  const canDeliver = can(PERMISSIONS.DESK_DELIVERY_MANAGE);
  const canRepeat = can(PERMISSIONS.DESK_REPAIRS_UPDATE);
  const { bootstrap } = useDeskConfig();
  const { busy, notice, fieldErrors, clearFieldError, clearNotice, runMutation } = useMutationFeedback();
  const [applicable, setApplicable] = useState(Boolean(jobSheet.warranty?.applicable));
  const [durationDays, setDurationDays] = useState(String(jobSheet.warranty?.durationDays ?? bootstrap?.config.defaultWarrantyDays ?? 30));
  const [coveredScope, setCoveredScope] = useState(jobSheet.warranty?.coveredScope || '');
  const [exclusions, setExclusions] = useState(jobSheet.warranty?.exclusions || '');
  const [receivedByName, setReceivedByName] = useState(jobSheet.customer?.name || '');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [repeatProblem, setRepeatProblem] = useState('');
  const [confirmDeliver, setConfirmDeliver] = useState(false);
  const [createdRepeat, setCreatedRepeat] = useState<{ id: string; jobNumber: string } | null>(null);

  const isClosed = Boolean(jobSheet.closedAt || jobSheet.lifecycleStatus === 'CLOSED');
  const balanceDue = jobSheet.paymentSummary?.balanceDue ?? 0;

  const handleSaveWarranty = async (e: FormEvent) => {
    e.preventDefault();
    const res = await runMutation(
      () => adminSaveWarranty(token, jobSheet._id, {
        applicable,
        durationDays: applicable ? Number(durationDays) || 0 : 0,
        coveredScope: coveredScope || undefined,
        exclusions: exclusions || undefined,
      }),
      'Repair-specific warranty updated.',
    );
    if (res) onUpdated();
  };

  const executeDeliver = async () => {
    const res = await runMutation(
      () => adminDeliverJobSheet(token, jobSheet._id, {
        receivedByName: receivedByName || undefined,
        deliveryNotes: deliveryNotes || undefined,
        closeJobSheet: true,
      }),
      'Device delivered and Job Sheet closed (90-day customer link expiry started).',
    );
    setConfirmDeliver(false);
    if (res) onUpdated();
  };

  const handleRepeat = async (e: FormEvent) => {
    e.preventDefault();
    const res = await runMutation(
      () => adminCreateRepeatJobSheet(token, jobSheet._id, { reportedProblem: repeatProblem }),
      'Linked repeat Job Sheet created.',
    );
    if (res?.data?._id) {
      setCreatedRepeat({ id: res.data._id, jobNumber: res.data.jobNumber });
      setRepeatProblem('');
      onUpdated();
    }
  };

  return (
    <div className="space-y-4 no-print">
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}

      {canDeliver && (
      <SectionCard className="space-y-3.5">
        <h2 className="text-base font-bold text-[var(--brand-primary)]">Warranty &amp; Delivery</h2>
        <form onSubmit={handleSaveWarranty} className="space-y-2.5 border-b border-[var(--brand-border-subtle)] pb-3.5">
          <label className="sd-compact flex items-center gap-2 text-xs sm:text-sm font-semibold text-[var(--brand-text)] cursor-pointer">
            <input type="checkbox" checked={applicable} disabled={isClosed} onChange={(e) => setApplicable(e.target.checked)} />
            <span>Repair-specific warranty applies</span>
          </label>
          {applicable && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <FormInput
                id="warDays" label="Duration (Days)" type="number" min={1} max={3650} required disabled={isClosed}
                error={fieldErrors.durationDays} value={durationDays}
                onChange={(e) => { clearFieldError('durationDays'); setDurationDays(e.target.value); }}
              />
              <FormInput id="warScope" label="Covered Scope" disabled={isClosed} error={fieldErrors.coveredScope} value={coveredScope} onChange={(e) => setCoveredScope(e.target.value)} placeholder="e.g., Replaced DC jack & soldering" />
              <FormInput id="warExcl" label="Exclusions" disabled={isClosed} error={fieldErrors.exclusions} value={exclusions} onChange={(e) => setExclusions(e.target.value)} placeholder="Liquid damage, physical cracks" />
            </div>
          )}
          {!isClosed && <Button size="sm" type="submit" variant="outline" loading={busy}>Save Warranty</Button>}
        </form>

        {!isClosed ? (
          <form onSubmit={(e) => { e.preventDefault(); setConfirmDeliver(true); }} className="space-y-3">
            {balanceDue > 0 && (
              <StateBanner tone="error" message={`Delivery blocked until ₹${balanceDue.toFixed(2)} balance due is collected.`} />
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <FormInput id="delName" label="Received By" error={fieldErrors.receivedByName} value={receivedByName} onChange={(e) => { clearFieldError('receivedByName'); setReceivedByName(e.target.value); }} placeholder="Customer or bearer name" />
              <FormInput id="delNotes" label="Delivery Note (Optional)" error={fieldErrors.deliveryNotes} value={deliveryNotes} onChange={(e) => setDeliveryNotes(e.target.value)} placeholder="Checked power & display at pickup" />
              <Button size="sm" type="submit" variant="primary" disabled={busy || balanceDue > 0}>Deliver &amp; Close</Button>
            </div>
          </form>
        ) : (
          <p className="text-xs font-semibold text-[var(--brand-green)]">
            Delivered{jobSheet.deliveredAt ? ` on ${new Date(jobSheet.deliveredAt).toLocaleString('en-IN')}` : ''} · Job Sheet Closed.
          </p>
        )}
      </SectionCard>
      )}

      {canRepeat && (
      <details open={isClosed || Boolean(createdRepeat)} className="bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-[var(--radius-card)] p-4 sm:p-5">
        <summary className="cursor-pointer text-sm font-bold text-[var(--brand-primary)] select-none">Warranty Repeat Repair (Linked Job Sheet)</summary>
        {createdRepeat && <p className="mt-3 text-xs font-semibold text-[var(--brand-green)]">Created <Link href={`/desk/job-sheets/${createdRepeat.id}`} className="underline font-bold">{createdRepeat.jobNumber}</Link> linked to {jobSheet.jobNumber}.</p>}
        <form onSubmit={handleRepeat} className="mt-3 flex flex-wrap gap-3 items-end">
          <div className="w-full sm:flex-1 sm:min-w-[240px]">
            <FormInput
              id="repeatProb" label="Repeat Issue Reported" required error={fieldErrors.reportedProblem}
              value={repeatProblem} placeholder="Describe recurring fault under warranty"
              onChange={(e) => { clearFieldError('reportedProblem'); setRepeatProblem(e.target.value); }}
            />
          </div>
          <Button type="submit" variant="secondary" loading={busy}>Create Linked Job Sheet</Button>
        </form>
      </details>
      )}

      <ConfirmDialog
        open={confirmDeliver} title="Confirm Device Delivery & Closure" confirmLabel="Deliver & Close" danger={false} loading={busy}
        message={`Mark ${jobSheet.jobNumber} delivered to "${receivedByName || jobSheet.customer?.name || 'customer'}" and close this Job Sheet? This sends the delivery email and starts the 90-day customer link expiry.`}
        onConfirm={executeDeliver} onCancel={() => setConfirmDeliver(false)}
      />
    </div>
  );
}
