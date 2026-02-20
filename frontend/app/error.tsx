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
            <div className="text-center max-w-lg mx-auto bg-white border border-blue-100 shadow-sm rounded-3xl p-8 sm:p-12">
                <div className="text-8xl sm:text-9xl mb-6">⚠️</div>
                <h1 className="text-3xl sm:text-4xl font-extrabold text-blue-900 mb-4">Something went wrong!</h1>
                <p className="text-gray-600 mb-8 text-[16px] leading-relaxed font-medium">
                    An unexpected error occurred. We apologize for the inconvenience. Our team has been notified.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                    <button
                        onClick={() => reset()}
                        className="gradient-accent text-white px-8 py-4 rounded-xl font-bold hover:shadow-lg transition-all text-[16px]"
                    >
                        Try Again
                    </button>
                    <Link
                        href="/"
                        className="bg-gray-100 text-blue-900 px-8 py-4 rounded-xl font-bold hover:bg-gray-200 transition-colors text-[16px]"
                    >
                        Go Home
                    </Link>
                </div>
            </div>
        </div>
    );
}
