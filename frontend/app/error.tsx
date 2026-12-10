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
        <div className="min-h-[70vh] flex items-center justify-center section-pad px-4">
            <div className="text-center max-w-lg mx-auto bg-white border border-slate-200 rounded-xl p-8 sm:p-10">
                <p className="text-xs font-semibold uppercase tracking-wider text-red-700 mb-2">Error</p>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-3">Something went wrong</h1>
                <p className="text-slate-600 mb-7 text-base leading-relaxed">
                    An unexpected error occurred. Please try again or return to the home page.
                </p>
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    <button
                        type="button"
                        onClick={() => reset()}
                        className="bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white px-7 py-3 rounded-lg font-semibold transition-colors text-base"
                    >
                        Try Again
                    </button>
                    <Link
                        href="/"
                        className="bg-slate-100 text-slate-900 px-7 py-3 rounded-lg font-semibold hover:bg-slate-200 transition-colors text-base"
                    >
                        Go Home
                    </Link>
                </div>
            </div>
        </div>
    );
}
