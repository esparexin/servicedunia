'use client';

import type { ReactNode } from 'react';
import { PaginationBar, type PaginationProps } from './PaginationBar';

export type { PaginationProps };

export interface TableColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right';
  render: (row: T) => ReactNode;
}

export interface DataTableProps<T> {
  caption: string;
  columns: Array<TableColumn<T>>;
  rows: T[];
  rowKey: (row: T) => string;
  emptyMessage?: string;
  emptyAction?: ReactNode;
  loading?: boolean;
  pagination?: PaginationProps;
}

/** Accessible, container-query responsive data table with shared pagination bar. */
export function DataTable<T>({
  caption,
  columns,
  rows,
  rowKey,
  emptyMessage = 'No records found.',
  emptyAction,
  loading = false,
  pagination,
}: DataTableProps<T>) {
  if (rows.length === 0) {
    return (
      <div className={`space-y-3 transition-opacity ${loading ? 'opacity-70' : ''}`} aria-busy={loading}>
        <div className="bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-xl px-4 py-7 text-center space-y-3">
          <p className="text-sm font-medium text-slate-600">{emptyMessage}</p>
          {emptyAction && <div className="flex justify-center">{emptyAction}</div>}
        </div>
        {pagination && pagination.total > 0 && <PaginationBar {...pagination} />}
      </div>
    );
  }

  return (
    <div className={`space-y-3 transition-opacity ${loading ? 'opacity-70' : ''}`} aria-busy={loading}>
      <div className="bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-xl overflow-hidden shadow-[var(--shadow-card)] sd-table-container">
        <div className="overflow-x-auto" role="region" aria-label={caption} tabIndex={0}>
          <table className="w-full text-left text-sm sd-responsive-table">
            <caption className="visually-hidden">{caption}</caption>
            <thead className="bg-[var(--brand-surface-subtle)] border-b border-[var(--brand-border)] text-[var(--brand-muted)] font-bold text-xs uppercase tracking-wider">
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    scope="col"
                    className={`px-4 py-3 ${col.align === 'right' ? 'text-right' : 'text-left'}`}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--brand-border-subtle)]">
              {rows.map((row) => (
                <tr key={rowKey(row)} className="hover:bg-[var(--brand-primary-light)]/40 transition-colors">
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      data-label={col.header}
                      className={`px-4 py-3 ${col.align === 'right' ? 'text-right' : 'text-left'}`}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {pagination && <PaginationBar {...pagination} />}
    </div>
  );
}
