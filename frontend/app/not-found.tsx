import Link from 'next/link';

export default function NotFound() {
    return (
        <div className="min-h-[70vh] flex items-center justify-center section-pad px-4">
            <div className="text-center max-w-lg mx-auto bg-white border border-slate-200 rounded-xl p-8 sm:p-10">
                <h1 className="text-4xl sm:text-5xl font-extrabold text-[var(--brand-primary)] mb-2">404</h1>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3">Page Not Found</h2>
                <p className="text-slate-600 mb-7 text-base leading-relaxed">
                    The page you are looking for does not exist or has been moved.
                </p>
                <Link
                    href="/"
                    className="bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white px-7 py-3 rounded-lg font-semibold transition-colors inline-block text-base"
                >
                    Return Home
                </Link>
            </div>
        </div>
    );
}
