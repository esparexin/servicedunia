'use client';

import { useEffect } from 'react';
import { resolveBoundaryError } from '@servicedunia/contracts';
import { ErrorView } from '@/components/ui/ErrorView';

export default function DeskError({
  error,
  reset,
}: {
  error: Error & { digest?: string; status?: number; code?: string };
  reset: () => void;
}) {
  const { status, code } = resolveBoundaryError(error);

  useEffect(() => {
    console.error('[DeskRouteError]', error?.digest || 'Service Desk error');
  }, [error]);

  return (
    <ErrorView
      audience="staff"
      code={code}
      status={status}
      primaryHref="/desk/job-sheets"
      primaryLabel="Back to Job Sheets"
      showWhatsAppSupport={false}
      onRetry={() => reset()}
    />
  );
}
