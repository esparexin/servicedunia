import Link from 'next/link';

export default function NotFound() {
    return (
        <div className="min-h-[70vh] flex items-center justify-center section-pad px-4">
            <div className="text-center max-w-lg mx-auto bg-white border border-blue-100 shadow-sm rounded-3xl p-8 sm:p-12">
                <div className="text-8xl sm:text-9xl mb-6">🔍</div>
                <h1 className="text-4xl sm:text-5xl font-extrabold text-blue-900 mb-4">404</h1>
                <h2 className="text-2xl sm:text-3xl font-bold text-gray-800 mb-4">Page Not Found</h2>
                <p className="text-gray-600 mb-8 text-[16px] leading-relaxed font-medium">
                    Oops! The page you are looking for doesn&apos;t exist or has been moved. Let&apos;s get you back on track.
                </p>
                <Link
                    href="/"
                    className="gradient-accent text-white px-8 py-4 rounded-xl font-bold hover:shadow-lg transition-all inline-block text-[16px]"
                >
                    Return Home
                </Link>
            </div>
        </div>
    );
}
