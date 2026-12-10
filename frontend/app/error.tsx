'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-[65vh] flex items-center justify-center section-pad px-4">
      <div className="text-center max-w-md mx-auto space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-red-700">Error</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--brand-text)]">Something went wrong</h1>
        <p className="text-[var(--brand-muted)] text-base leading-relaxed pb-2">
          An unexpected error occurred. Please try again or return to the home page.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            type="button"
            onClick={() => reset()}
            className="bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white px-6 py-3 rounded-lg font-semibold transition-colors text-base"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="border border-[var(--brand-border)] bg-white text-[var(--brand-text)] px-6 py-3 rounded-lg font-semibold hover:bg-slate-50 transition-colors text-base"
          >
            Go Home
          </Link>
        </div>
      </div>
    </div>
  );
}
