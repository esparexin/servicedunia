import Link from 'next/link';
import type { ReactNode } from 'react';

export function SectionCard({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`bg-white border border-slate-200 rounded-xl p-5 sm:p-6 ${className}`}>
      {children}
    </div>
  );
}

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

/** Accessible breadcrumb trail shared across public service, category, about, and blog pages. */
export function BreadcrumbNav({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav className="mb-5" aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs sm:text-sm text-[var(--brand-muted)] leading-snug">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5 min-w-0">
              {idx > 0 && <span className="text-slate-400 select-none" aria-hidden="true">/</span>}
              {item.href && !isLast ? (
                <Link
                  href={item.href}
                  className="inline-flex items-center hover:text-[var(--brand-primary)] transition-colors whitespace-nowrap py-0.5"
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  className="text-slate-900 font-medium truncate max-w-[14rem] sm:max-w-none"
                  aria-current={isLast ? 'page' : undefined}
                >
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
