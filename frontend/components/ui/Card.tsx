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
    <div className={`min-w-0 bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-[var(--radius-card)] shadow-[var(--shadow-card)] p-4 sm:p-5 ${className}`}>
      {children}
    </div>
  );
}

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

/** Accessible breadcrumb trail shared across public service, category, about, and blog pages. */
export function PageHeader({
  title,
  subtitle,
  action,
  className = '',
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 ${className}`}>
      <div className="min-w-[160px] flex-1">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight leading-tight text-[var(--brand-text)]">
          {title}
        </h1>
        {subtitle && (
          <p className="text-xs sm:text-sm text-[var(--brand-muted)] mt-1 leading-relaxed">{subtitle}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function BreadcrumbNav({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav className="mb-5" aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs sm:text-sm text-[var(--brand-muted)] leading-snug">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5 min-w-0 max-w-full">
              {idx > 0 && <span className="text-[var(--brand-muted)] select-none shrink-0" aria-hidden="true">/</span>}
              {item.href && !isLast ? (
                <Link
                  href={item.href}
                  className="inline-flex items-center hover:text-[var(--brand-primary)] transition-colors whitespace-nowrap py-0.5"
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  className="text-[var(--brand-text)] font-medium break-words"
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
