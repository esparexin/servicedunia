'use client';

import { BUSINESS_SETTINGS, ERROR_CODES, resolveErrorDescriptor } from '@servicedunia/contracts';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const copy = resolveErrorDescriptor(ERROR_CODES.INTERNAL_ERROR, 'public', undefined, 500);

  return (
    <html lang="en">
      <body className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-[#0F172A] p-4">
        <div className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 text-center space-y-4">
          <svg className="w-16 h-16 mx-auto" viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <rect x="10" y="14" width="44" height="30" rx="6" fill="#EFF8FB" stroke="#006d91" strokeWidth="2.5" />
            <path d="M6 50h52M22 30h4l2-5 3 10 2-5h4" stroke="#177820" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <p className="text-xs font-bold uppercase tracking-wider text-[#006d91]">500 · {BUSINESS_SETTINGS.brandName}</p>
          <h1 className="text-2xl font-extrabold text-[#0F172A]">{copy.title}</h1>
          <p className="text-sm text-[#475569] leading-relaxed">{copy.message}</p>
          <p className="text-xs text-[#475569] border-t border-slate-100 pt-2">{copy.messageTe}</p>
          <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-1">
            <button
              type="button"
              onClick={() => reset()}
              className="min-h-[44px] bg-[#006d91] hover:bg-[#005470] text-white px-5 py-2.5 rounded-lg font-semibold text-sm transition-colors"
            >
              Refresh Page
            </button>
            <a
              href={BUSINESS_SETTINGS.phoneHref}
              className="min-h-[44px] border border-[#E2E8F0] bg-white text-[#0F172A] px-5 py-2.5 rounded-lg font-semibold text-sm inline-flex items-center justify-center"
            >
              Call {BUSINESS_SETTINGS.phoneDisplay}
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
