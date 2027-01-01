'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ROLES } from '@servicedunia/contracts';
import { adminGetSettings, type SiteSettings } from '@/lib/api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { StateBanner } from '@/components/ui/StateBanner';
import { SectionCard } from '@/components/ui/Card';
import { TabsNav, type TabOption } from '@/components/ui/Tabs';
import { AboutEditorPanel } from './AboutEditorPanel';
import { AdminUserManagerPanel } from './AdminUserManagerPanel';
import { BusinessSettingsForm, type SettingsFormTab } from './BusinessSettingsForm';

export type SettingsTabId = SettingsFormTab | 'about' | 'users';

const ALL_TABS: ReadonlyArray<TabOption<SettingsTabId> & { superAdminOnly?: boolean }> = [
  { id: 'business', label: 'Business', superAdminOnly: true },
  { id: 'coverage', label: 'Coverage & Maps', superAdminOnly: true },
  { id: 'brand', label: 'Brand & SEO', superAdminOnly: true },
  { id: 'about', label: 'About Us' },
  { id: 'users', label: 'Users', superAdminOnly: true },
];

function resolveInitialTab(raw: string | null, isSuperAdmin: boolean): SettingsTabId {
  if (!isSuperAdmin) return 'about';
  const match = ALL_TABS.find((t) => t.id === raw);
  return match ? match.id : 'business';
}

export function AdminSettingsWorkspace() {
  const { token, admin } = useAdminAuth();
  const searchParams = useSearchParams();
  const isSuperAdmin = admin?.role === ROLES.SUPER_ADMIN;
  const visibleTabs = ALL_TABS.filter((t) => !t.superAdminOnly || isSuperAdmin);
  const requestedTab = searchParams.get('tab');
  const restrictedDeepLink = Boolean(!isSuperAdmin && requestedTab && requestedTab !== 'about');

  const [selectedTab, setSelectedTab] = useState<SettingsTabId>(() => resolveInitialTab(requestedTab, isSuperAdmin));
  const activeTab: SettingsTabId = visibleTabs.some((t) => t.id === selectedTab) ? selectedTab : visibleTabs[0].id;
  const [visitedTabs, setVisitedTabs] = useState<ReadonlySet<SettingsTabId>>(() => new Set([activeTab]));

  const { data: settings, loading, error, reload } = useAsyncResource(
    (signal) => adminGetSettings(token || '', signal).then((res) => res.data),
    {} as SiteSettings,
    [token, isSuperAdmin],
    Boolean(token && isSuperAdmin),
  );

  const selectTab = (next: SettingsTabId) => {
    setSelectedTab(next);
    setVisitedTabs((prev) => (prev.has(next) ? prev : new Set(prev).add(next)));
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', next);
      window.history.replaceState(null, '', url.toString());
    }
  };

  const isFormTab = activeTab === 'business' || activeTab === 'coverage' || activeTab === 'brand';
  const showAbout = visitedTabs.has('about') || activeTab === 'about';
  const showUsers = isSuperAdmin && (visitedTabs.has('users') || activeTab === 'users');

  return (
    <div className="space-y-4 min-w-0">
      {restrictedDeepLink && (
        <StateBanner tone="warning" message="Only Super Admin can access business configuration or team user management. Showing About Us." />
      )}

      <TabsNav tabs={visibleTabs} activeId={activeTab} onChange={selectTab} ariaLabel="Settings sections" idPrefix="settings-tab" />

      {isSuperAdmin && (
        <div role="tabpanel" aria-labelledby={`settings-tab-${isFormTab ? activeTab : 'business'}`} hidden={!isFormTab} className="min-w-0">
          {error && <StateBanner tone="error" message={error} onRetry={reload} />}
          {loading ? (
            <StateBanner tone="loading" message="Loading settings..." />
          ) : (
            <SectionCard>
              <BusinessSettingsForm
                token={token}
                initial={settings}
                activeTab={isFormTab ? activeTab : 'business'}
                onFocusTab={selectTab}
                onSaved={reload}
              />
            </SectionCard>
          )}
        </div>
      )}

      {showAbout && (
        <div role="tabpanel" aria-labelledby="settings-tab-about" hidden={activeTab !== 'about'} className="min-w-0">
          <SectionCard>
            <AboutEditorPanel embedded />
          </SectionCard>
        </div>
      )}

      {showUsers && (
        <div role="tabpanel" aria-labelledby="settings-tab-users" hidden={activeTab !== 'users'} className="min-w-0">
          <AdminUserManagerPanel embedded />
        </div>
      )}
    </div>
  );
}
