'use client';

import { useState } from 'react';
import {
  BUSINESS_SETTINGS,
  type ApprovalDecision,
  type PublicJobSheetDto,
} from '@servicedunia/contracts';
import { confirmPublicJobSheetDecision, getPublicJobSheetByToken } from '@/lib/operations-api';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Card';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ApprovalConfirmDialog } from './ApprovalConfirmDialog';
import { PublicJobSheetFinancials } from './PublicJobSheetFinancials';

export function PublicJobSheetView({
  viewToken,
  initialDecision,
  approvalToken,
}: {
  viewToken: string;
  initialDecision?: ApprovalDecision | null;
  approvalToken?: string;
}) {
  const { data: jobSheet, loading, error, reload } = useAsyncResource(
    () => getPublicJobSheetByToken(viewToken).then((res) => res.data),
    null as PublicJobSheetDto | null,
    [viewToken],
    Boolean(viewToken),
  );

  const [pendingDecision, setPendingDecision] = useState<ApprovalDecision | null>(
    initialDecision && approvalToken ? initialDecision : null,
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmationNote, setConfirmationNote] = useState('');

  const handleConfirm = async () => {
    if (!pendingDecision || !approvalToken) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      await confirmPublicJobSheetDecision(viewToken, { decision: pendingDecision, approvalToken });
      setConfirmationNote(
        pendingDecision === 'APPROVED'
          ? 'Your repair approval is confirmed. ServiceDunia will begin work and send your confirmation email.'
          : 'Your estimate rejection has been recorded. Our team will keep your Job Sheet open and contact you.',
      );
      setPendingDecision(null);
      reload();
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to confirm your decision.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <StateBanner tone="loading" message="Loading your secure Job Sheet..." />
      </div>
    );
  }

  if (error || !jobSheet) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 space-y-4">
        <SectionCard className="text-center space-y-3">
          <h1 className="text-2xl font-extrabold text-slate-900">{BUSINESS_SETTINGS.brandName} — Customer Job Sheet</h1>
          <StateBanner tone="error" message={error || 'This Job Sheet link is invalid, revoked, or expired.'} />
          <p className="text-sm text-slate-600">
            Need help accessing your repair status? Call us at{' '}
            <a href={BUSINESS_SETTINGS.phoneHref} className="font-semibold text-[var(--brand-primary)] underline">
              {BUSINESS_SETTINGS.phoneDisplay}
            </a>.
          </p>
        </SectionCard>
      </div>
    );
  }

  const estimate = jobSheet.currentEstimate;
  const approval = jobSheet.latestApproval;
  const canConfirmFromLink = Boolean(approvalToken && approval?.status === 'PENDING' && estimate);

  return (
    <main id="main-content" className="min-h-screen bg-slate-50 py-6 sm:py-10 px-4">
      <div className="max-w-3xl mx-auto space-y-5">
        <SectionCard className="border-t-4 border-t-[var(--brand-primary)]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-green)]">{BUSINESS_SETTINGS.brandName} Service Status</p>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">{jobSheet.jobNumber}</h1>
              <p className="text-xs text-slate-600 mt-1">
                Customer: <strong>{jobSheet.customerName}</strong> · Received {new Date(jobSheet.receivedAt).toLocaleDateString('en-IN')}
                {jobSheet.parentJobNumber ? ` · Repeat linked to ${jobSheet.parentJobNumber}` : ''}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <StatusBadge tone="info">{jobSheet.lifecycleStatus.replace(/_/g, ' ')}</StatusBadge>
              {jobSheet.fulfillmentMode && (
                <StatusBadge tone="neutral">{jobSheet.fulfillmentMode.replace(/_/g, ' ')}</StatusBadge>
              )}
              <StatusBadge tone={approval?.status === 'APPROVED' ? 'success' : approval?.status === 'REJECTED' ? 'danger' : 'warning'}>
                Approval: {approval?.status || 'NOT_REQUESTED'}
              </StatusBadge>
            </div>
          </div>
        </SectionCard>

        {confirmationNote && <StateBanner tone="success" message={confirmationNote} />}

        <SectionCard className="space-y-3 text-sm">
          <h2 className="text-base font-bold text-slate-900">Device &amp; Reported Issue</h2>
          <p><strong>Device:</strong> {jobSheet.device.brand} {jobSheet.device.model || ''} ({jobSheet.device.deviceType})</p>
          {jobSheet.device.serialOrImei && <p><strong>Serial / IMEI:</strong> {jobSheet.device.serialOrImei}</p>}
          <p><strong>Reported Problem:</strong> {jobSheet.reportedProblem}</p>
          {jobSheet.physicalCondition && <p><strong>Condition:</strong> {jobSheet.physicalCondition}</p>}
          {jobSheet.receivedAccessories && <p><strong>Accessories:</strong> {jobSheet.receivedAccessories}</p>}
        </SectionCard>

        {estimate && (
          <SectionCard className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900">Diagnosis &amp; Estimate (v{estimate.version})</h2>
              <span className="text-xl font-extrabold text-[var(--brand-primary)]">₹{estimate.totalEstimatedAmount.toFixed(2)}</span>
            </div>
            <p className="text-sm text-slate-700"><strong>Diagnosis:</strong> {estimate.diagnosis}</p>
            <p className="text-sm text-slate-700"><strong>Proposed Repair:</strong> {estimate.proposedRepair}</p>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden text-sm">
              {estimate.lineItems.map((item, idx) => (
                <div key={idx} className="px-4 py-2.5 flex items-center justify-between gap-2 bg-white">
                  <span>{item.label} (x{item.quantity})</span>
                  <span className="font-bold text-slate-900">₹{item.lineTotal.toFixed(2)}</span>
                </div>
              ))}
            </div>

            {canConfirmFromLink && (
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <Button variant="accent" className="flex-1" onClick={() => setPendingDecision('APPROVED')}>
                  Approve Repair
                </Button>
                <Button variant="danger" className="flex-1" onClick={() => setPendingDecision('REJECTED')}>
                  Reject Repair
                </Button>
              </div>
            )}
          </SectionCard>
        )}

        <PublicJobSheetFinancials jobSheet={jobSheet} />

        <footer className="text-center text-xs text-slate-600 pt-2">
          Questions? Call {BUSINESS_SETTINGS.brandName} at{' '}
          <a href={BUSINESS_SETTINGS.phoneHref} className="font-semibold text-[var(--brand-primary)] hover:underline">
            {BUSINESS_SETTINGS.phoneDisplay}
          </a>
        </footer>
      </div>

      <ApprovalConfirmDialog
        open={Boolean(pendingDecision)}
        decision={pendingDecision}
        jobNumber={jobSheet.jobNumber}
        estimate={estimate}
        busy={submitting}
        error={submitError}
        onConfirm={handleConfirm}
        onCancel={() => { setPendingDecision(null); setSubmitError(''); }}
      />
    </main>
  );
}
