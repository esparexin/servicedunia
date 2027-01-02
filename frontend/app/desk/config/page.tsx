import { Suspense } from 'react';
import { DeskConfigPanel } from '@/components/desk/DeskConfigPanel';
import { StateBanner } from '@/components/ui/StateBanner';

export default function DeskConfigPage() {
  return (
    <Suspense fallback={<StateBanner tone="loading" message="Loading configuration..." />}>
      <DeskConfigPanel />
    </Suspense>
  );
}
