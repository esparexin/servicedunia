'use client';

import { useEffect } from 'react';
import { ERROR_CODES } from '@servicedunia/contracts';
import { ErrorView } from '@/components/ui/ErrorView';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string; status?: number; code?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[RouteError]', error?.digest || error?.message || 'Unexpected error');
  }, [error]);

  return (
    <ErrorView
      audience="public"
      code={ERROR_CODES.INTERNAL_ERROR}
      status={typeof error?.status === 'number' ? error.status : 500}
      primaryHref="/"
      primaryLabel="Return Home"
      secondaryHref="/services"
      secondaryLabel="Browse Services"
      showWhatsAppSupport
      onRetry={() => reset()}
    />
  );
}
