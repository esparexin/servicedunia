'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import type { AdminJobSheetDto } from '@servicedunia/contracts';
import { adminCreateRepeatJobSheet, adminDeliverJobSheet, adminSaveWarranty } from '@/lib/billing-api';
import { useDeskConfig } from '@/hooks/useDeskConfig';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Card';
import { FormInput } from '@/components/ui/FormField';
import { StateBanner } from '@/components/ui/StateBanner';

export function WarrantyDeliveryPanel({
  token,
  jobSheet,
  onUpdated,
}: {
  token: string;
  jobSheet: AdminJobSheetDto;
  onUpdated: () => void;
}) {
  const { bootstrap } = useDeskConfig();
  const { busy, notice, clearNotice, runMutation } = useMutationFeedback();
  const [applicable, setApplicable] = useState(Boolean(jobSheet.warranty?.applicable));
  const [durationDays, setDurationDays] = useState(String(jobSheet.warranty?.durationDays ?? bootstrap?.config.defaultWarrantyDays ?? 30));
  const [coveredScope, setCoveredScope] = useState(jobSheet.warranty?.coveredScope || '');
  const [exclusions, setExclusions] = useState(jobSheet.warranty?.exclusions || '');
  const [receivedByName, setReceivedByName] = useState(jobSheet.customer?.name || '');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [repeatProblem, setRepeatProblem] = useState('');
  const [createdRepeat, setCreatedRepeat] = useState<{ id: string; jobNumber: string } | null>(null);

  const isClosed = Boolean(jobSheet.closedAt || jobSheet.lifecycleStatus === 'CLOSED');
  const balanceDue = jobSheet.paymentSummary?.balanceDue ?? 0;

  const handleSaveWarranty = async (e: FormEvent) => {
    e.preventDefault();
    const res = await runMutation(
      () =>
        adminSaveWarranty(token, jobSheet._id, {
          applicable,
          durationDays: applicable ? Number(durationDays) || 0 : 0,
          coveredScope: coveredScope || undefined,
          exclusions: exclusions || undefined,
        }),
      'Repair-specific warranty updated.',
    );
    if (res) onUpdated();
  };

  const handleDeliver = async (e: FormEvent) => {
    e.preventDefault();
    const res = await runMutation(
      () =>
        adminDeliverJobSheet(token, jobSheet._id, {
          receivedByName: receivedByName || undefined,
          deliveryNotes: deliveryNotes || undefined,
          closeJobSheet: true,
        }),
      'Device delivered and Job Sheet closed (90-day customer link expiry started).',
    );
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
    <div className="space-y-5 no-print">
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}

      <SectionCard className="space-y-4">
        <h2 className="text-lg font-bold text-blue-900">Optional Repair-Specific Warranty &amp; Delivery</h2>
        <form onSubmit={handleSaveWarranty} className="space-y-3 border-b border-slate-100 pb-4">
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <input type="checkbox" checked={applicable} disabled={isClosed} onChange={(e) => setApplicable(e.target.checked)} />
            Repair-specific warranty applies to this Job Sheet
          </label>
          {applicable && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <FormInput id="warDays" label="Duration (Days)" type="number" min={1} max={3650} required disabled={isClosed} value={durationDays} onChange={(e) => setDurationDays(e.target.value)} />
              <FormInput id="warScope" label="Covered Scope" disabled={isClosed} value={coveredScope} onChange={(e) => setCoveredScope(e.target.value)} placeholder="e.g., Replaced DC jack & soldering" />
              <FormInput id="warExcl" label="Exclusions" disabled={isClosed} value={exclusions} onChange={(e) => setExclusions(e.target.value)} placeholder="Liquid damage, physical cracks" />
            </div>
          )}
          {!isClosed && <Button type="submit" size="sm" variant="secondary" disabled={busy}>Save Warranty</Button>}
        </form>

        {!isClosed ? (
          <form onSubmit={handleDeliver} className="space-y-3">
            {balanceDue > 0 && (
              <StateBanner tone="error" message={`Delivery blocked until ₹${balanceDue.toFixed(2)} balance due is collected.`} />
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <FormInput id="delName" label="Received By" value={receivedByName} onChange={(e) => setReceivedByName(e.target.value)} placeholder="Customer or bearer name" />
              <FormInput id="delNotes" label="Delivery Note (Optional)" value={deliveryNotes} onChange={(e) => setDeliveryNotes(e.target.value)} placeholder="Checked power & display at pickup" />
              <Button type="submit" variant="primary" disabled={busy || balanceDue > 0}>
                Deliver &amp; Close Job Sheet
              </Button>
            </div>
          </form>
        ) : (
          <p className="text-xs font-semibold text-emerald-700">
            Delivered{jobSheet.deliveredAt ? ` on ${new Date(jobSheet.deliveredAt).toLocaleString('en-IN')}` : ''} · Job Sheet Closed.
          </p>
        )}
      </SectionCard>

      <SectionCard className="space-y-3">
        <h3 className="text-base font-bold text-blue-900">Warranty Repeat Repair (Linked Job Sheet)</h3>
        {createdRepeat && (
          <p className="text-xs font-semibold text-emerald-700">
            Created <Link href={`/desk/job-sheets/${createdRepeat.id}`} className="underline font-bold">{createdRepeat.jobNumber}</Link> linked to {jobSheet.jobNumber}.
          </p>
        )}
        <form onSubmit={handleRepeat} className="flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-[240px]">
            <FormInput id="repeatProb" label="Repeat Issue Reported" required value={repeatProblem} onChange={(e) => setRepeatProblem(e.target.value)} placeholder="Describe recurring fault under warranty" />
          </div>
          <Button type="submit" size="sm" variant="secondary" disabled={busy}>Create Linked Job Sheet</Button>
        </form>
      </SectionCard>
    </div>
  );
}
