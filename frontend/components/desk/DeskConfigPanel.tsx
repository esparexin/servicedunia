'use client';

import { useState, type FormEvent } from 'react';
import { DEVICE_TYPES, ROLES, type DeskBootstrapDto, type DeviceType } from '@servicedunia/contracts';
import { adminUpdateDeskConfig } from '@/lib/operations-api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useDeskConfig } from '@/hooks/useDeskConfig';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/Card';
import { FormInput, FormTextarea } from '@/components/ui/FormField';
import { HistoryIcon } from '@/components/ui/Icons';
import { StateBanner } from '@/components/ui/StateBanner';
import { PublicationAuditModal } from '@/components/admin/PublicationAuditModal';
import { BrandManagerSection } from './BrandManagerSection';
import { DeviceModelManagerSection } from './DeviceModelManagerSection';

function ConfigFormInner({
  token,
  isSuperAdmin,
  bootstrap,
  onSaved,
}: {
  token: string;
  isSuperAdmin: boolean;
  bootstrap: DeskBootstrapDto;
  onSaved: () => void;
}) {
  const [defaultWarrantyDays, setDefaultWarrantyDays] = useState(String(bootstrap.config.defaultWarrantyDays));
  const [nonGstNotice, setNonGstNotice] = useState(bootstrap.config.nonGstNotice);
  const [conditionPresets, setConditionPresets] = useState(bootstrap.config.physicalConditionPresets.join('\n'));
  const [accessoryPresets, setAccessoryPresets] = useState(bootstrap.config.receivedAccessoriesPresets.join('\n'));
  const [symptomText, setSymptomText] = useState(
    (bootstrap.config.commonProblemPresets || []).map((p) => `${p.key} | ${p.label} | ${p.deviceTypes.join(',')}`).join('\n'),
  );
  const { busy, notice, clearNotice, runMutation } = useMutationFeedback();

  const parseSymptomPresets = () => {
    const valid = new Set(Object.values(DEVICE_TYPES));
    return symptomText.split('\n').map((line) => {
      const [key, label, types] = line.split('|').map((s) => s.trim());
      const deviceTypes = (types || '').split(',').map((t) => t.trim() as DeviceType).filter((t) => valid.has(t));
      return key && label ? { key, label, deviceTypes: deviceTypes.length ? deviceTypes : [DEVICE_TYPES.LAPTOP] } : null;
    }).filter((x): x is NonNullable<typeof x> => Boolean(x));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const res = await runMutation(
      () =>
        adminUpdateDeskConfig(token, {
          defaultWarrantyDays: Number(defaultWarrantyDays) || 0,
          nonGstNotice,
          physicalConditionPresets: conditionPresets.split('\n').map((s) => s.trim()).filter(Boolean),
          receivedAccessoriesPresets: accessoryPresets.split('\n').map((s) => s.trim()).filter(Boolean),
          commonProblemPresets: parseSymptomPresets(),
        }),
      'Service Desk configuration updated.',
    );
    if (res) onSaved();
  };

  return (
    <form onSubmit={handleSave} className="bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-xl p-4 sm:p-5 space-y-4">
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--brand-muted)] border-b border-[var(--brand-border-subtle)] pb-3">
        <span>Prefixes: <strong>{bootstrap.prefixes.jobSheet}</strong> / <strong>{bootstrap.prefixes.bill}</strong> / <strong>{bootstrap.prefixes.receipt}</strong></span>
        <span>Approval TTL: <strong>{bootstrap.approvalRequestTtlHours}h</strong></span>
        <span>Post-close Expiry: <strong>{bootstrap.postClosureAccessDays} days</strong></span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <FormInput label="Default Warranty (Days)" type="number" min={0} max={3650} disabled={!isSuperAdmin} value={defaultWarrantyDays} onChange={(e) => setDefaultWarrantyDays(e.target.value)} />
        <FormInput label="Non-GST Notice" disabled={!isSuperAdmin} value={nonGstNotice} onChange={(e) => setNonGstNotice(e.target.value)} />
      </div>
      <details className="border-t border-[var(--brand-border-subtle)] pt-3">
        <summary className="cursor-pointer text-xs font-bold text-[var(--brand-primary)] select-none">Intake &amp; Problem Presets</summary>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-3">
          <FormTextarea label="Physical Condition Presets (1 per line)" rows={4} disabled={!isSuperAdmin} value={conditionPresets} onChange={(e) => setConditionPresets(e.target.value)} />
          <FormTextarea label="Received Accessories Presets (1 per line)" rows={4} disabled={!isSuperAdmin} value={accessoryPresets} onChange={(e) => setAccessoryPresets(e.target.value)} />
          <div className="sm:col-span-2">
            <FormTextarea label="Common Problem Presets (key | label | DEVICE_TYPE,...)" rows={4} disabled={!isSuperAdmin} value={symptomText} onChange={(e) => setSymptomText(e.target.value)} />
          </div>
        </div>
      </details>
      {isSuperAdmin && <Button type="submit" size="sm" className="w-full sm:w-auto" loading={busy}>Save Configuration</Button>}
    </form>
  );
}

export function DeskConfigPanel() {
  const { token, admin } = useAdminAuth();
  const { bootstrap, loading, error, reload } = useDeskConfig();
  const [activeTab, setActiveTab] = useState<'brands' | 'models' | 'settings'>('brands');
  const [auditOpen, setAuditOpen] = useState(false);
  const isSuperAdmin = admin?.role === ROLES.SUPER_ADMIN;

  if (loading) return <StateBanner tone="loading" message="Loading Service Desk configuration..." />;
  if (error || !bootstrap) return <StateBanner tone="error" message={error || 'Unable to load configuration.'} onRetry={reload} />;

  return (
    <div className="space-y-3.5">
      <PageHeader title="Brands & Config" />
      {!isSuperAdmin && <StateBanner tone="info" message="View only: only Super Admin can modify Desk configuration or publish brands." />}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--brand-border)] pb-2.5">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Desk configuration sections">
          {([
            ['brands', 'Brands & Models'],
            ['models', 'Repair Models'],
            ['settings', 'Desk Settings'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={activeTab === key}
              onClick={() => setActiveTab(key)}
              className={`sd-compact min-h-[36px] inline-flex items-center px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                activeTab === key
                  ? 'bg-[var(--brand-primary)] text-white border-[var(--brand-primary)]'
                  : 'bg-[var(--brand-surface)] text-[var(--brand-text)] border-[var(--brand-border)] hover:border-[var(--brand-primary)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {isSuperAdmin && activeTab === 'settings' && (
          <Button size="sm" variant="ghost" icon={<HistoryIcon />} onClick={() => setAuditOpen(true)}>Audit History</Button>
        )}
      </div>
      <div role="tabpanel">
        {activeTab === 'brands' ? (
          <BrandManagerSection token={token || ''} isSuperAdmin={isSuperAdmin} onChanged={reload} />
        ) : activeTab === 'models' ? (
          <DeviceModelManagerSection token={token || ''} isSuperAdmin={isSuperAdmin} />
        ) : (
          <ConfigFormInner key={bootstrap.config.updatedAt || 'init'} token={token || ''} isSuperAdmin={isSuperAdmin} bootstrap={bootstrap} onSaved={reload} />
        )}
      </div>
      {isSuperAdmin && (
        <PublicationAuditModal open={auditOpen} onClose={() => setAuditOpen(false)} token={token || ''} entityType="BRAND" />
      )}
    </div>
  );
}
