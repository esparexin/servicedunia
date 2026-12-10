import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-[65vh] flex items-center justify-center section-pad px-4">
      <div className="text-center max-w-md mx-auto space-y-3">
        <h1 className="text-4xl sm:text-5xl font-extrabold text-[var(--brand-primary)]">404</h1>
        <h2 className="text-xl sm:text-2xl font-bold text-[var(--brand-text)]">Page Not Found</h2>
        <p className="text-[var(--brand-muted)] text-base leading-relaxed pb-2">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link
          href="/"
          className="bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white px-6 py-3 rounded-lg font-semibold transition-colors inline-block text-base"
        >
          Return Home
        </Link>
      </div>
    </div>
  );
}
