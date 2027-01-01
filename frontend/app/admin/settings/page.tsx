import { Suspense } from 'react';
import { AdminSettingsWorkspace } from '@/components/admin/AdminSettingsWorkspace';
import { PageHeader } from '@/components/ui/Card';
import { StateBanner } from '@/components/ui/StateBanner';

export default function AdminSettingsPage() {
  return (
    <div className="space-y-4">
      <PageHeader title="Settings" />
      <Suspense fallback={<StateBanner tone="loading" message="Loading settings..." />}>
        <AdminSettingsWorkspace />
      </Suspense>
    </div>
  );
}
