'use client';

import { useEffect } from 'react';
import { resolveBoundaryError } from '@servicedunia/contracts';
import { ErrorView } from '@/components/ui/ErrorView';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string; status?: number; code?: string };
  reset: () => void;
}) {
  const { status, code } = resolveBoundaryError(error);

  useEffect(() => {
    console.error('[RouteError]', error?.digest || 'Unexpected route error');
  }, [error]);

  return (
    <ErrorView
      audience="public"
      code={code}
      status={status}
      primaryHref="/"
      primaryLabel="Return Home"
      secondaryHref="/services"
      secondaryLabel="Browse Services"
      showWhatsAppSupport
      onRetry={() => reset()}
    />
  );
}
