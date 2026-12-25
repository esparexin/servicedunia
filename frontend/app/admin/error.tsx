'use client';

import { useEffect } from 'react';
import { ERROR_CODES } from '@servicedunia/contracts';
import { ErrorView } from '@/components/ui/ErrorView';

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[AdminRouteError]', error?.digest || error?.message || 'Admin error');
  }, [error]);

  return (
    <ErrorView
      audience="staff"
      code={ERROR_CODES.INTERNAL_ERROR}
      status={500}
      title="Admin Workspace Error"
      message="An unexpected error interrupted this admin view. Your saved server records are safe."
      primaryHref="/admin/dashboard"
      primaryLabel="Back to Dashboard"
      showWhatsAppSupport={false}
      onRetry={() => reset()}
    />
  );
}
