export function SkeletonPanel({
  variant = 'cards',
  label = 'Loading content...',
}: {
  variant?: 'cards' | 'table' | 'detail';
  label?: string;
}) {
  return (
    <div role="status" aria-live="polite" aria-label={label} className="space-y-4">
      <span className="visually-hidden">{label}</span>
      {variant === 'detail' ? (
        <div className="bg-white border border-[var(--brand-border)] rounded-xl p-5 space-y-4">
          <div className="h-6 w-48 rounded-md sd-skeleton" />
          <div className="h-4 w-full rounded-md sd-skeleton" />
          <div className="h-4 w-4/5 rounded-md sd-skeleton" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="h-14 rounded-lg sd-skeleton" />
            <div className="h-14 rounded-lg sd-skeleton" />
            <div className="h-14 rounded-lg sd-skeleton" />
            <div className="h-14 rounded-lg sd-skeleton" />
          </div>
        </div>
      ) : variant === 'table' ? (
        <div className="bg-white border border-[var(--brand-border)] rounded-xl p-4 space-y-3">
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="flex items-center justify-between gap-3 py-2 border-b border-slate-100 last:border-0">
              <div className="h-4 w-1/3 rounded sd-skeleton" />
              <div className="h-4 w-1/4 rounded sd-skeleton" />
              <div className="h-7 w-20 rounded-md sd-skeleton" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((card) => (
            <div key={card} className="bg-white border border-[var(--brand-border)] rounded-xl p-5 space-y-3">
              <div className="h-5 w-2/3 rounded sd-skeleton" />
              <div className="h-3.5 w-full rounded sd-skeleton" />
              <div className="h-3.5 w-4/5 rounded sd-skeleton" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
