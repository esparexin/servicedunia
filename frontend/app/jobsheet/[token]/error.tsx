'use client';

import { useEffect } from 'react';
import { ERROR_CODES } from '@servicedunia/contracts';
import { ErrorView } from '@/components/ui/ErrorView';

export default function CustomerJobSheetError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[JobSheetRouteError]', error?.digest || error?.message || 'Customer Job Sheet error');
  }, [error]);

  return (
    <div className="min-h-screen bg-[var(--brand-bg)]">
      <ErrorView
        audience="jobsheet"
        code={ERROR_CODES.INTERNAL_ERROR}
        status={500}
        showWhatsAppSupport={false}
        showPhoneSupport
        onRetry={() => reset()}
      />
    </div>
  );
}
