'use client';

import './globals.css';
import { useEffect } from 'react';
import { BUSINESS_SETTINGS, resolveBoundaryError } from '@servicedunia/contracts';
import { ErrorView } from '@/components/ui/ErrorView';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string; status?: number; code?: string };
  reset: () => void;
}) {
  const { status, code } = resolveBoundaryError(error);

  useEffect(() => {
    console.error('[GlobalError]', error?.digest || 'Unexpected root layout error');
  }, [error]);

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{`Temporary System Issue | ${BUSINESS_SETTINGS.brandName}`}</title>
      </head>
      <body className="min-h-screen bg-[var(--brand-bg)] text-[var(--brand-text)] antialiased">
        <main id="main-content" className="min-h-screen flex flex-col justify-center">
          <ErrorView
            audience="public"
            code={code}
            status={status}
            primaryHref="/"
            primaryLabel="Return Home"
            secondaryHref="/services"
            secondaryLabel="Browse Services"
            showWhatsAppSupport
            showPhoneSupport
            onRetry={() => reset()}
          />
        </main>
      </body>
    </html>
  );
}
