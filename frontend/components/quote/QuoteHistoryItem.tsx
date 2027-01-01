'use client';

import Link from 'next/link';
import type { GuestQuotationDetail } from '@servicedunia/contracts';
import { getGuestQuotationPdfUrl } from '@/lib/quote-api';
import { EyeIcon } from '@/components/ui/Icons';

export function QuoteHistoryItem({ quotation }: { quotation: GuestQuotationDetail }) {
  return (
    <li className="p-4 flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0 space-y-0.5">
        <div className="flex items-center gap-2">
          <Link href={`/quote/history/${quotation.id}`} className="text-sm font-bold text-[var(--brand-text)] hover:text-[var(--brand-primary)] hover:underline">
            {quotation.referenceNumber}
          </Link>
          <span className="text-[11px] font-semibold uppercase text-[var(--brand-primary)]">{quotation.status}</span>
        </div>
        <p className="text-xs text-[var(--brand-muted)]">
          {quotation.requestedItems.length} item(s) · {new Date(quotation.createdAt).toLocaleDateString('en-IN')}
          {quotation.expectedResponseText ? ` · Expected: ${quotation.expectedResponseText}` : ''}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2 shrink-0 print:hidden">
        {quotation.issuedDocument && (
          <a
            href={getGuestQuotationPdfUrl(quotation.id)}
            target="_blank"
            rel="noopener noreferrer"
            className="sd-compact min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--brand-primary)] text-xs font-semibold text-[var(--brand-primary)] hover:bg-[var(--brand-primary-light)] inline-flex items-center"
          >
            Download PDF
          </a>
        )}
        <Link
          href={`/quote/history/${quotation.id}`}
          aria-label={`View quotation ${quotation.referenceNumber}`}
          className="sd-compact min-h-[36px] min-w-[36px] px-3 py-1.5 rounded-lg bg-[var(--brand-surface-subtle)] border border-[var(--brand-border)] text-xs font-semibold text-[var(--brand-text)] hover:border-[var(--brand-primary)] inline-flex items-center gap-1.5"
        >
          <EyeIcon className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline">View</span>
        </Link>
      </div>
    </li>
  );
}
