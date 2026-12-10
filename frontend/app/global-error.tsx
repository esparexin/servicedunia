'use client';

export default function GlobalError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    return (
        <html lang="en">
            <body>
                <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
                    <div className="text-center max-w-lg mx-auto bg-white border border-slate-200 rounded-xl p-8 sm:p-10">
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-3">Application Error</h1>
                        <p className="text-slate-600 mb-7 text-base leading-relaxed">
                            We are experiencing a temporary system issue. Please refresh the page or try again later.
                        </p>
                        <button
                            type="button"
                            onClick={() => reset()}
                            className="bg-[#006BB6] hover:bg-[#005594] text-white px-7 py-3 rounded-lg font-semibold transition-colors text-base"
                        >
                            Refresh Page
                        </button>
                    </div>
                </div>
            </body>
        </html>
    );
}
