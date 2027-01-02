'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { PERMISSIONS } from '@servicedunia/contracts';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useDeskConfig } from '@/hooks/useDeskConfig';
import { PermissionGate } from '@/components/auth/PermissionGate';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/Card';
import { HistoryIcon } from '@/components/ui/Icons';
import { StateBanner } from '@/components/ui/StateBanner';
import { PublicationAuditModal } from '@/components/admin/PublicationAuditModal';
import { BrandManagerSection } from './BrandManagerSection';
import { DeskSettingsForm } from './DeskSettingsForm';
import { DeviceModelManagerSection } from './DeviceModelManagerSection';

export function DeskConfigPanel() {
  const { token, can } = useAdminAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const canBrands = can(PERMISSIONS.SHARED_BRANDS_MANAGE) || can(PERMISSIONS.DESK_MODELS_READ);
  const canModels = can(PERMISSIONS.DESK_MODELS_READ);
  const canSettings = can(PERMISSIONS.DESK_CONFIG_MANAGE);
  const canWriteBrands = can(PERMISSIONS.SHARED_BRANDS_MANAGE);
  const canPublishBrands = can(PERMISSIONS.SHARED_BRANDS_PUBLISH);
  const canWriteModels = can(PERMISSIONS.DESK_MODELS_WRITE);
  const canPublishModels = can(PERMISSIONS.DESK_MODELS_PUBLISH);
  const { bootstrap, loading, error, reload } = useDeskConfig();
  const [auditOpen, setAuditOpen] = useState(false);

  const availableTabs: Array<readonly ['brands' | 'models' | 'settings', string]> = [
    ...(canBrands ? [['brands', 'Brands Registry'] as const] : []),
    ...(canModels ? [['models', 'Repair Models'] as const] : []),
    ...(canSettings ? [['settings', 'Desk Settings'] as const] : []),
  ];
  const requestedTab = searchParams.get('tab');
  const activeTab = availableTabs.find(([key]) => key === requestedTab)?.[0] || availableTabs[0]?.[0] || 'brands';

  if (!canBrands && !canModels && !canSettings) {
    return <PermissionGate anyOf={[PERMISSIONS.DESK_MODELS_READ, PERMISSIONS.SHARED_BRANDS_MANAGE, PERMISSIONS.DESK_CONFIG_MANAGE]}>{null}</PermissionGate>;
  }
  if (activeTab === 'settings' && loading) return <StateBanner tone="loading" message="Loading Service Desk configuration..." />;
  if (activeTab === 'settings' && (error || !bootstrap)) return <StateBanner tone="error" message={error || 'Unable to load configuration.'} onRetry={reload} />;

  return (
    <div className="space-y-3.5">
      <PageHeader title={activeTab === 'settings' ? 'Desk Settings' : 'Brands & Models'} />
      {activeTab !== 'settings' && !canWriteBrands && !canWriteModels && (
        <StateBanner tone="info" message="View only: your role can browse models and brands without modifying them." />
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--brand-border)] pb-2.5">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Desk configuration sections">
          {availableTabs.map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={activeTab === key}
              onClick={() => router.replace(`/desk/config?tab=${key}`)}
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
        {canSettings && activeTab === 'settings' && (
          <Button size="sm" variant="ghost" icon={<HistoryIcon />} onClick={() => setAuditOpen(true)}>Audit History</Button>
        )}
      </div>
      <div role="tabpanel">
        {activeTab === 'brands' ? (
          <BrandManagerSection token={token || ''} canWrite={canWriteBrands} isSuperAdmin={canPublishBrands} onChanged={reload} />
        ) : activeTab === 'models' ? (
          <DeviceModelManagerSection token={token || ''} canWrite={canWriteModels} isSuperAdmin={canPublishModels} />
        ) : bootstrap ? (
          <DeskSettingsForm key={bootstrap.config.updatedAt || 'init'} token={token || ''} isSuperAdmin={canSettings} bootstrap={bootstrap} onSaved={reload} />
        ) : null}
      </div>
      {canSettings && <PublicationAuditModal open={auditOpen} onClose={() => setAuditOpen(false)} token={token || ''} entityType="BRAND" />}
    </div>
  );
}
