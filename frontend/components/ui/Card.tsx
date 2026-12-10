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
    <nav className="text-xs text-slate-600 mb-4 font-medium flex flex-wrap items-center gap-1.5" aria-label="Breadcrumb">
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <span key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
            {idx > 0 && <span className="text-slate-400" aria-hidden="true">/</span>}
            {item.href && !isLast ? (
              <Link href={item.href} className="hover:text-[var(--brand-primary)] transition-colors">
                {item.label}
              </Link>
            ) : (
              <span className="text-slate-900 font-semibold" aria-current={isLast ? 'page' : undefined}>
                {item.label}
              </span>
            )}
          </span>
        );
      })}
    </nav>
  );
}
