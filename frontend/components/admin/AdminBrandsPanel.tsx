'use client';

import { ROLES } from '@servicedunia/contracts';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { BrandManagerSection } from '@/components/desk/BrandManagerSection';
import { PageHeader } from '@/components/ui/Card';

/** Dedicated admin entry point reusing the canonical BrandManagerSection registry. */
export function AdminBrandsPanel() {
  const { token, admin } = useAdminAuth();

  return (
    <div className="space-y-4">
      <PageHeader
        title="Brands Registry"
        subtitle="Manage centralized hardware & service brands used across Service Desk and SmartQuote."
      />
      <BrandManagerSection
        token={token || ''}
        isSuperAdmin={admin?.role === ROLES.SUPER_ADMIN}
        onChanged={() => {}}
      />
    </div>
  );
}
