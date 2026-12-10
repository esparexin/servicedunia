'use client';

export default function GlobalError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    return (
        <html>
            <body>
                <div className="min-h-screen flex items-center justify-center bg-blue-50/50 p-4">
                    <div className="text-center max-w-lg mx-auto bg-white border border-blue-100 shadow-sm rounded-3xl p-8 sm:p-12">
                        <div className="text-8xl sm:text-9xl mb-6">🔌</div>
                        <h1 className="text-3xl sm:text-4xl font-extrabold text-blue-900 mb-4">Application Error</h1>
                        <p className="text-gray-600 mb-8 text-[16px] leading-relaxed font-medium">
                            We&apos;re experiencing a critical system issue. Please refresh the page or try again later.
                        </p>
                        <button
                            onClick={() => reset()}
                            className="gradient-accent text-white px-8 py-4 rounded-xl font-bold hover:shadow-lg transition-all text-[16px]"
                        >
                            Refresh Page
                        </button>
                    </div>
                </div>
            </body>
        </html>
    );
}
