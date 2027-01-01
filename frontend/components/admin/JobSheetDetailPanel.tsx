'use client';

import { useState } from 'react';
import Link from 'next/link';
import { adminGetJobSheet, adminReissueJobSheetAccess } from '@/lib/operations-api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ModalDialog';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { StickyActionBar } from '@/components/desk/StickyActionBar';
import { JobSheetPrintView } from '@/components/documents/JobSheetPrintView';
import { BillReceiptPrintView } from '@/components/documents/BillReceiptPrintView';
import { EstimateEditorPanel } from '@/components/admin/EstimateEditorPanel';
import { LifecycleHistoryPanel } from '@/components/admin/LifecycleHistoryPanel';
import { JobExpensesPanel } from '@/components/admin/JobExpensesPanel';
import { BillingPaymentsPanel } from '@/components/admin/BillingPaymentsPanel';
import { WarrantyDeliveryPanel } from '@/components/admin/WarrantyDeliveryPanel';

export function JobSheetDetailPanel({ jobSheetId }: { jobSheetId: string }) {
  const { token, admin } = useAdminAuth();
  const [freshLink, setFreshLink] = useState('');
  const [confirmReissue, setConfirmReissue] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | 'estimate' | 'billing' | 'delivery' | 'history'>('all');
  const { busy, notice, clearNotice, runMutation } = useMutationFeedback();

  const { data: jobSheet, loading, error, reload } = useAsyncResource(
    () => adminGetJobSheet(token || '', jobSheetId).then((res) => res.data),
    null,
    [token, jobSheetId],
    Boolean(token && jobSheetId),
  );

  const handleReissue = async () => {
    if (!token) return;
    const res = await runMutation(() => adminReissueJobSheetAccess(token, jobSheetId), 'Issued new customer Job Sheet link (previous link revoked).');
    if (res?.data?.customerAccessUrl) {
      setFreshLink(res.data.customerAccessUrl);
      setConfirmReissue(false);
      reload();
    }
  };

  if (loading) return <StateBanner tone="loading" message="Loading Job Sheet..." />;
  if (error || !jobSheet) return <StateBanner tone="error" message={error || 'Job Sheet not found.'} onRetry={reload} />;

  const balanceDue = jobSheet.paymentSummary?.balanceDue ?? 0;
  const isClosed = Boolean(jobSheet.closedAt || jobSheet.lifecycleStatus === 'CLOSED');
  const nextStep =
    (jobSheet.lifecycleStatus === 'RECEIVED' || jobSheet.lifecycleStatus === 'DIAGNOSIS') && activeTab !== 'estimate'
      ? { label: 'Diagnosis & Estimate', tab: 'estimate' as const }
      : balanceDue > 0 && activeTab !== 'billing'
        ? { label: 'Record Payment', tab: 'billing' as const }
        : !isClosed && activeTab !== 'delivery'
          ? { label: 'Warranty & Deliver', tab: 'delivery' as const }
          : null;

  return (
    <div className="space-y-4 pb-16">
      <div className="flex flex-wrap items-center justify-between gap-2 no-print">
        <div>
          <Link href="/desk/job-sheets" className="text-xs font-semibold text-[var(--brand-primary)] hover:underline">← Job Sheets</Link>
          <h1 className="text-lg sm:text-[1.375rem] font-extrabold tracking-tight leading-tight text-[var(--brand-primary)] mt-0.5">{jobSheet.jobNumber}</h1>
          {typeof jobSheet.parentJobSheet === 'object' && jobSheet.parentJobSheet?.jobNumber && (
            <Link href={`/desk/job-sheets/${jobSheet.parentJobSheet._id}`} className="text-xs font-semibold text-[var(--brand-green)] hover:underline">
              Repeat link: {jobSheet.parentJobSheet.jobNumber}
            </Link>
          )}
        </div>
        <StatusBadge tone="info">{jobSheet.lifecycleStatus.replace(/_/g, ' ')}</StatusBadge>
      </div>

      <div className="sd-pill-track border-b border-[var(--brand-border)] pb-2.5 no-print" role="tablist" aria-label="Job sheet workspace sections">
        {([
          ['all', 'All & Print'],
          ['estimate', 'Estimate & Approval'],
          ['billing', 'Billing & Expenses'],
          ['delivery', 'Warranty & Delivery'],
          ['history', 'Lifecycle'],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={activeTab === key}
            onClick={() => setActiveTab(key)}
            className={`sd-compact shrink-0 min-h-[36px] inline-flex items-center px-3 py-1 rounded-lg text-xs font-semibold border whitespace-nowrap transition-colors ${
              activeTab === key ? 'bg-[var(--brand-primary)] text-white border-[var(--brand-primary)]' : 'bg-[var(--brand-surface)] text-[var(--brand-text)] border-[var(--brand-border)] hover:border-[var(--brand-primary)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}
      {freshLink && <StateBanner tone="info" message={`New Customer Job Sheet URL: ${freshLink}`} onDismiss={() => setFreshLink('')} />}

      <div className={activeTab === 'all' ? 'space-y-6' : 'hidden print:block space-y-6'}>
        <JobSheetPrintView jobSheet={jobSheet} onPrint={() => window.print()} />
        <BillReceiptPrintView jobSheet={jobSheet} />
      </div>

      {token && (activeTab === 'all' || activeTab === 'estimate') && <EstimateEditorPanel token={token} jobSheet={jobSheet} onUpdated={reload} />}
      {token && (activeTab === 'all' || activeTab === 'billing') && <JobExpensesPanel token={token} jobSheet={jobSheet} onUpdated={reload} />}
      {token && (activeTab === 'all' || activeTab === 'billing') && <BillingPaymentsPanel token={token} adminRole={admin?.role} jobSheet={jobSheet} onUpdated={reload} />}
      {token && (activeTab === 'all' || activeTab === 'delivery') && <WarrantyDeliveryPanel token={token} jobSheet={jobSheet} onUpdated={reload} />}
      {token && (activeTab === 'all' || activeTab === 'history') && <LifecycleHistoryPanel token={token} jobSheet={jobSheet} onUpdated={reload} />}

      {(jobSheet.staffNotes || jobSheet.internalNotes) && (
        <SectionCard className="bg-[var(--brand-warning-bg)]/40 border-[var(--brand-warning-border)] no-print space-y-2">
          <h2 className="text-sm font-bold text-[var(--brand-warning)] uppercase tracking-wider">Internal Staff &amp; Technician Notes (Private)</h2>
          {jobSheet.staffNotes && <p className="text-sm text-[var(--brand-text)]"><strong>Intake Note:</strong> {jobSheet.staffNotes}</p>}
          {jobSheet.internalNotes && <p className="text-sm text-[var(--brand-text)]"><strong>Technician Note:</strong> {jobSheet.internalNotes}</p>}
        </SectionCard>
      )}

      <StickyActionBar>
        {!isClosed && <Button variant="ghost" size="sm" onClick={() => setConfirmReissue(true)}>Reissue Link</Button>}
        <Button variant="secondary" size="sm" onClick={() => window.print()}>Print</Button>
        {nextStep && <Button variant="primary" size="sm" onClick={() => setActiveTab(nextStep.tab)}>{nextStep.label}</Button>}
      </StickyActionBar>

      <ConfirmDialog
        open={confirmReissue}
        title="Reissue Customer Job Sheet Link"
        message="This will revoke the previous customer access URL immediately and generate a new secure link. Continue?"
        confirmLabel="Reissue Link"
        danger={false}
        loading={busy}
        onConfirm={handleReissue}
        onCancel={() => setConfirmReissue(false)}
      />
    </div>
  );
}
