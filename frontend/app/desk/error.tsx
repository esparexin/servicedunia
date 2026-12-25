'use client';

import { useEffect } from 'react';
import { ERROR_CODES } from '@servicedunia/contracts';
import { ErrorView } from '@/components/ui/ErrorView';

export default function DeskError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[DeskRouteError]', error?.digest || error?.message || 'Service Desk error');
  }, [error]);

  return (
    <ErrorView
      audience="staff"
      code={ERROR_CODES.INTERNAL_ERROR}
      status={500}
      title="Service Desk Error"
      message="This Service Desk screen encountered an unexpected error. Reload or return to Job Sheets."
      primaryHref="/desk/job-sheets"
      primaryLabel="Back to Job Sheets"
      showWhatsAppSupport={false}
      onRetry={() => reset()}
    />
  );
}
