'use client';

import { useState } from 'react';
import type { AdminJobSheetDto } from '@servicedunia/contracts';
import {
  adminRetryJobSheetNotification,
  adminReturnJobSheetDevice,
  adminUpdateJobSheetLifecycle,
} from '@/lib/operations-api';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Card';
import { FormInput, FormSelect } from '@/components/ui/FormField';
import { ConfirmDialog, ModalDialog } from '@/components/ui/ModalDialog';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';

const LIFECYCLE_CHOICES = ['DIAGNOSIS', 'IN_REPAIR', 'TESTING', 'COMPLETED', 'READY_FOR_DELIVERY'];

export function LifecycleHistoryPanel({
  token, jobSheet, onUpdated,
}: {
  token: string;
  jobSheet: AdminJobSheetDto;
  onUpdated: () => void;
}) {
  const [lifecycle, setLifecycle] = useState<string>(jobSheet.lifecycleStatus);
  const [testingSummary, setTestingSummary] = useState(jobSheet.testingSummary || '');
  const [showReturn, setShowReturn] = useState(false);
  const [returnReason, setReturnReason] = useState('');
  const [closeImmediately, setCloseImmediately] = useState(true);
  const [confirmComplete, setConfirmComplete] = useState(false);
  const { busy, notice, fieldErrors, clearFieldError, clearNotice, runMutation } = useMutationFeedback();

  const submitLifecycle = async () => {
    const res = await runMutation(
      () => adminUpdateJobSheetLifecycle(token, jobSheet._id, { lifecycleStatus: lifecycle, testingSummary }),
      'Repair lifecycle updated.',
    );
    setConfirmComplete(false);
    if (res) onUpdated();
  };

  const handleLifecycleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (lifecycle === 'COMPLETED' && jobSheet.lifecycleStatus !== 'COMPLETED') {
      setConfirmComplete(true);
      return;
    }
    void submitLifecycle();
  };

  const handleReturnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await runMutation(
      () => adminReturnJobSheetDevice(token, jobSheet._id, { reason: returnReason, closeImmediately }),
      'Device return recorded.',
    );
    if (res) { setShowReturn(false); setReturnReason(''); onUpdated(); }
  };

  return (
    <div className="space-y-5 no-print">
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}

      <SectionCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold text-[var(--brand-primary)]">Repair Operations &amp; Lifecycle</h2>
          {!jobSheet.closedAt && (
            <Button size="sm" variant="danger" onClick={() => setShowReturn(true)}>Return Device Without Repair</Button>
          )}
        </div>
        <form onSubmit={handleLifecycleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <FormSelect label="Repair Stage" value={lifecycle} onChange={(e) => setLifecycle(e.target.value)}>
            {LIFECYCLE_CHOICES.map((st) => <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>)}
          </FormSelect>
          <FormInput label="Testing / QA Result" error={fieldErrors.testingSummary} placeholder="e.g. Stress test passed 30m" value={testingSummary} onChange={(e) => { clearFieldError('testingSummary'); setTestingSummary(e.target.value); }} />
          <Button type="submit" loading={busy}>Update Repair Stage</Button>
        </form>
      </SectionCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <SectionCard className="space-y-3">
          <h3 className="text-base font-bold text-[var(--brand-primary)]">Approval History</h3>
          {(jobSheet.approvalHistory || []).length === 0 ? (
            <p className="text-xs text-slate-500">No approval requests issued yet.</p>
          ) : (
            <ul className="space-y-2 text-xs">
              {(jobSheet.approvalHistory || []).map((item, idx) => (
                <li key={item.requestId || idx} className="p-2.5 rounded-lg border border-slate-200 flex flex-wrap justify-between gap-2">
                  <span>v{item.estimateVersion} · {item.authorizationMethod || item.channel || 'EMAIL'}</span>
                  <StatusBadge tone={item.status === 'APPROVED' ? 'success' : item.status === 'REJECTED' ? 'danger' : 'neutral'}>{item.status}</StatusBadge>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard className="space-y-3">
          <h3 className="text-base font-bold text-[var(--brand-primary)]">MSG91 Notification Log</h3>
          {(jobSheet.notifications || []).length === 0 ? (
            <p className="text-xs text-slate-500">No notifications recorded yet.</p>
          ) : (
            <ul className="space-y-2 text-xs">
              {(jobSheet.notifications || []).map((log) => (
                <li key={log._id} className="p-2.5 rounded-lg border border-slate-200 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-800">{log.templateKey.replace(/_/g, ' ')}</span>
                    <StatusBadge tone={log.status === 'ACCEPTED_BY_PROVIDER' ? 'success' : 'danger'}>{log.status}</StatusBadge>
                  </div>
                  <p className="text-slate-600">{log.recipientMasked} · {log.errorSummary || log.providerMessageId || 'Recorded'}</p>
                  {log.status === 'FAILED' && (
                    <Button size="sm" variant="secondary" loading={busy} onClick={() => runMutation(() => adminRetryJobSheetNotification(token, jobSheet._id, log._id), 'Retry dispatched.').then((ok) => ok && onUpdated())}>
                      Retry Email
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      <ModalDialog open={showReturn} onClose={() => setShowReturn(false)} title="Return Device Without Repair">
        <form onSubmit={handleReturnSubmit} className="space-y-4">
          <FormInput label="Return Reason / Note" required error={fieldErrors.reason} placeholder="e.g. Customer declined repair scope" value={returnReason} onChange={(e) => { clearFieldError('reason'); setReturnReason(e.target.value); }} />
          <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
            <input type="checkbox" checked={closeImmediately} onChange={(e) => setCloseImmediately(e.target.checked)} />
            <span>Close Job Sheet now (starts 90-day customer link expiry)</span>
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setShowReturn(false)}>Cancel</Button>
            <Button type="submit" variant="danger" loading={busy}>Confirm Return</Button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmDialog
        open={confirmComplete}
        title="Mark Repair Completed"
        message="Updating stage to COMPLETED sends a repair-completed email notification to the customer. Continue?"
        confirmLabel="Mark Completed"
        danger={false}
        loading={busy}
        onConfirm={submitLifecycle}
        onCancel={() => setConfirmComplete(false)}
      />
    </div>
  );
}
