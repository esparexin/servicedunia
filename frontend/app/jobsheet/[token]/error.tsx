'use client';

import { useEffect } from 'react';
import { resolveBoundaryError } from '@servicedunia/contracts';
import { ErrorView } from '@/components/ui/ErrorView';

export default function CustomerJobSheetError({
  error,
  reset,
}: {
  error: Error & { digest?: string; status?: number; code?: string };
  reset: () => void;
}) {
  const { status, code } = resolveBoundaryError(error);

  useEffect(() => {
    console.error('[JobSheetRouteError]', error?.digest || 'Customer Job Sheet error');
  }, [error]);

  return (
    <div className="min-h-screen bg-[var(--brand-bg)]">
      <ErrorView
        audience="jobsheet"
        code={code}
        status={status}
        showWhatsAppSupport={false}
        showPhoneSupport
        onRetry={() => reset()}
      />
    </div>
  );
}
