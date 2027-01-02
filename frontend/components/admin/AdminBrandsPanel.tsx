'use client';

import { PERMISSIONS } from '@servicedunia/contracts';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { PermissionGate } from '@/components/auth/PermissionGate';
import { BrandManagerSection } from '@/components/desk/BrandManagerSection';
import { PageHeader } from '@/components/ui/Card';

/** Dedicated admin entry point reusing the canonical BrandManagerSection registry. */
export function AdminBrandsPanel() {
  const { token, can } = useAdminAuth();
  const canManage = can(PERMISSIONS.SHARED_BRANDS_MANAGE);
  const canPublish = can(PERMISSIONS.SHARED_BRANDS_PUBLISH);

  return (
    <PermissionGate anyOf={[PERMISSIONS.SHARED_BRANDS_MANAGE]} denialMessage="Only administrators with Shared Brands management access can open this registry.">
      <div className="space-y-4">
        <PageHeader
          title="Shared Brands Registry"
          subtitle="Manage centralized hardware & service brands used across ServiceDunia, Desk, and Smart Quote."
        />
        <BrandManagerSection
          token={token || ''}
          canWrite={canManage}
          isSuperAdmin={canPublish}
          onChanged={() => {}}
        />
      </div>
    </PermissionGate>
  );
}
