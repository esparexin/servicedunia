'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { PERMISSIONS } from '@servicedunia/contracts';
import { adminGetSettings, type SiteSettings } from '@/lib/api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { PermissionGate } from '@/components/auth/PermissionGate';
import { SectionCard } from '@/components/ui/Card';
import { StateBanner } from '@/components/ui/StateBanner';
import { TabsNav, type TabOption } from '@/components/ui/Tabs';
import { BusinessSettingsForm, type SettingsFormTab } from './BusinessSettingsForm';

export type SettingsTabId = SettingsFormTab;

const SETTINGS_TABS: ReadonlyArray<TabOption<SettingsTabId>> = [
  { id: 'business', label: 'Business' },
  { id: 'coverage', label: 'Coverage & Maps' },
  { id: 'brand', label: 'Brand & SEO' },
];

const REDIRECT_TABS: Record<string, string> = {
  about: '/admin/about',
  users: '/admin/users',
};

function resolveInitialTab(raw: string | null): SettingsTabId {
  return SETTINGS_TABS.find((t) => t.id === raw)?.id || 'business';
}

export function AdminSettingsWorkspace() {
  const { token, can } = useAdminAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const canRead = can(PERMISSIONS.ADMIN_SETTINGS_READ);
  const requestedTab = searchParams.get('tab');
  const redirectTarget = requestedTab ? REDIRECT_TABS[requestedTab] : undefined;
  const [activeTab, setActiveTab] = useState<SettingsTabId>(() => resolveInitialTab(requestedTab));

  useEffect(() => {
    if (redirectTarget) router.replace(redirectTarget);
  }, [redirectTarget, router]);

  const { data: settings, loading, error, reload } = useAsyncResource(
    (signal) => adminGetSettings(token || '', signal).then((res) => res.data),
    {} as SiteSettings,
    [token, canRead],
    Boolean(token && canRead && !redirectTarget),
  );

  const selectTab = (next: SettingsTabId) => {
    setActiveTab(next);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', next);
      window.history.replaceState(null, '', url.toString());
    }
  };

  if (redirectTarget) {
    return <StateBanner tone="loading" message="Redirecting to section..." />;
  }

  return (
    <PermissionGate anyOf={[PERMISSIONS.ADMIN_SETTINGS_READ]} denialMessage="Only administrators with platform settings access can view configuration.">
      <div className="space-y-4 min-w-0">
        <TabsNav tabs={SETTINGS_TABS} activeId={activeTab} onChange={selectTab} ariaLabel="Settings sections" idPrefix="settings-tab" />
        <div role="tabpanel" aria-labelledby={`settings-tab-${activeTab}`} className="min-w-0">
          {error && <StateBanner tone="error" message={error} onRetry={reload} />}
          {loading ? (
            <StateBanner tone="loading" message="Loading settings..." />
          ) : (
            <SectionCard>
              <BusinessSettingsForm token={token} initial={settings} activeTab={activeTab} onFocusTab={selectTab} onSaved={reload} />
            </SectionCard>
          )}
        </div>
      </div>
    </PermissionGate>
  );
}
