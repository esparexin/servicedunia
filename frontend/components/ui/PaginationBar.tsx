'use client';

import { useId } from 'react';
import { PAGINATION_DEFAULTS, type PaginationMeta } from '@servicedunia/contracts';
import { Button } from './Button';

export interface PaginationProps extends PaginationMeta {
  onPageChange: (nextPage: number) => void;
  onLimitChange?: (nextLimit: number) => void;
  itemLabel?: string;
}

function getPageNumbers(page: number, pages: number): Array<number | 'ellipsis'> {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const result: Array<number | 'ellipsis'> = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(pages - 1, page + 1);
  if (start > 2) result.push('ellipsis');
  for (let p = start; p <= end; p += 1) result.push(p);
  if (end < pages - 1) result.push('ellipsis');
  result.push(pages);
  return result;
}

/** Centralized, mobile-responsive pagination bar with range summary, page numbers, and page-size selector. */
export function PaginationBar({
  page,
  pages,
  limit,
  total,
  onPageChange,
  onLimitChange,
  itemLabel = 'records',
}: PaginationProps) {
  const selectId = useId();
  const safePages = Math.max(1, pages || 1);
  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = total === 0 ? 0 : Math.min(total, page * limit);
  const pageNumbers = getPageNumbers(page, safePages);

  return (
    <div className="border border-[var(--brand-border)] rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--brand-surface)] text-xs font-semibold text-[var(--brand-text)]">
      <div className="flex flex-wrap items-center gap-3">
        <span>
          {total === 0 ? `0 ${itemLabel}` : `Showing ${start}–${end} of ${total} ${itemLabel}`}
        </span>
        {onLimitChange && (
          <label htmlFor={selectId} className="sd-compact inline-flex items-center gap-1.5 text-[var(--brand-muted)]">
            <span>Rows:</span>
            <select
              id={selectId}
              aria-label="Records per page"
              value={limit}
              onChange={(e) => onLimitChange(Number(e.target.value))}
              className="sd-compact min-h-[36px] bg-[var(--brand-surface-subtle)] border border-[var(--brand-border)] rounded-lg px-2.5 py-1 text-xs font-semibold text-[var(--brand-text)]"
            >
              {PAGINATION_DEFAULTS.PAGE_SIZE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <nav aria-label="Pagination" className="flex flex-wrap items-center gap-1.5">
        <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          Previous
        </Button>
        {pageNumbers.map((entry, idx) =>
          entry === 'ellipsis' ? (
            <span key={`e-${idx}`} className="px-1.5 text-slate-400" aria-hidden="true">
              …
            </span>
          ) : (
            <button
              key={entry}
              type="button"
              aria-label={`Page ${entry}`}
              aria-current={entry === page ? 'page' : undefined}
              onClick={() => onPageChange(entry)}
              className={`sd-compact min-w-[36px] min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                entry === page
                  ? 'bg-[var(--brand-primary)] text-white'
                  : 'bg-[var(--brand-surface)] border border-[var(--brand-border)] text-[var(--brand-text)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]'
              }`}
            >
              {entry}
            </button>
          ),
        )}
        <Button variant="ghost" size="sm" disabled={page >= safePages} onClick={() => onPageChange(page + 1)}>
          Next
        </Button>
      </nav>
    </div>
  );
}
