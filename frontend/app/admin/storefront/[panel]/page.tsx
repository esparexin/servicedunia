import { notFound } from 'next/navigation';
import { PERMISSIONS, storefrontPanels } from '@servicedunia/contracts';
import { PermissionGate } from '@/components/auth/PermissionGate';
import { StoreManager } from '@/components/admin/storefront/StoreManager';

export default async function StorefrontPage({ params }: { params: Promise<{ panel: string }> }) {
  const { panel } = await params;
  if (!Object.hasOwn(storefrontPanels, panel)) notFound();
  return (
    <PermissionGate allOf={[PERMISSIONS.STOREFRONT_READ]}>
      <StoreManager key={panel} panel={panel as keyof typeof storefrontPanels} />
    </PermissionGate>
  );
}
