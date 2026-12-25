'use client';

import { useEffect } from 'react';
import { resolveBoundaryError } from '@servicedunia/contracts';
import { ErrorView } from '@/components/ui/ErrorView';

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string; status?: number; code?: string };
  reset: () => void;
}) {
  const { status, code } = resolveBoundaryError(error);

  useEffect(() => {
    console.error('[AdminRouteError]', error?.digest || 'Admin error');
  }, [error]);

  return (
    <ErrorView
      audience="staff"
      code={code}
      status={status}
      primaryHref="/admin/dashboard"
      primaryLabel="Back to Dashboard"
      showWhatsAppSupport={false}
      onRetry={() => reset()}
    />
  );
}
