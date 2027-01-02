'use client';

import type { ReactNode } from 'react';
import type { Permission } from '@servicedunia/contracts';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { StateBanner } from '@/components/ui/StateBanner';

export interface PermissionGateProps {
  anyOf?: readonly Permission[];
  allOf?: readonly Permission[];
  fallback?: ReactNode;
  denialMessage?: string;
  children: ReactNode;
}

/**
 * UI defense-in-depth gate backed by @servicedunia/contracts RBAC permissions.
 * Backend authorization remains authoritative for every API endpoint.
 */
export function PermissionGate({
  anyOf,
  allOf,
  fallback,
  denialMessage = 'You do not have permission to access this section.',
  children,
}: PermissionGateProps) {
  const { can, canAny } = useAdminAuth();
  const passesAll = !allOf || allOf.length === 0 || allOf.every((perm) => can(perm));
  const passesAny = !anyOf || anyOf.length === 0 || canAny(anyOf);

  if (passesAll && passesAny) {
    return <>{children}</>;
  }

  if (fallback !== undefined) {
    return <>{fallback}</>;
  }

  return (
    <StateBanner
      tone="error"
      message={denialMessage}
      submessage="Ask a Super Admin to assign an application role with the required permission."
    />
  );
}
