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
  pagination,
}: DataTableProps<T>) {
  if (rows.length === 0) {
    return (
      <div className="space-y-3">
        <div className="bg-white border border-[var(--brand-border)] rounded-2xl px-6 py-10 text-center space-y-3">
          <p className="text-sm font-medium text-slate-600">{emptyMessage}</p>
          {emptyAction && <div className="flex justify-center">{emptyAction}</div>}
        </div>
        {pagination && pagination.total > 0 && <PaginationBar {...pagination} />}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden sd-table-container">
        <div className="overflow-x-auto" role="region" aria-label={caption} tabIndex={0}>
          <table className="w-full text-left text-sm sd-responsive-table">
            <caption className="visually-hidden">{caption}</caption>
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold text-xs uppercase tracking-wider">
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
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => (
                <tr key={rowKey(row)} className="hover:bg-slate-50 transition-colors">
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
