import type { ReactNode } from 'react';

/**
 * Native `<details>` disclosure section keeping DOM children mounted across collapse/expand
 * so unsaved form inputs are preserved cleanly without nested card borders.
 */
export function CollapsibleSection({
  title,
  hint,
  defaultOpen = false,
  className = '',
  children,
}: {
  title: string;
  hint?: string;
  defaultOpen?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <details open={defaultOpen} className={`group min-w-0 border-b border-[var(--brand-border)] last:border-b-0 ${className}`}>
      <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer select-none min-h-[44px] py-2.5 flex items-center justify-between gap-3 text-sm font-bold text-[var(--brand-text)] hover:text-[var(--brand-primary)] transition-colors">
        <span className="inline-flex items-center gap-2 min-w-0">
          <svg
            className="w-4 h-4 shrink-0 text-[var(--brand-muted)] transition-transform duration-150 group-open:rotate-90"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
          <span className="truncate">{title}</span>
        </span>
        {hint && <span className="text-xs font-medium text-[var(--brand-muted)] shrink-0 hidden sm:inline">{hint}</span>}
      </summary>
      <div className="pb-4 pt-1.5 min-w-0">{children}</div>
    </details>
  );
}
