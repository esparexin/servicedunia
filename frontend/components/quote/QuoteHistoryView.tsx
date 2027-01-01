'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useGuestQuotations } from '@/hooks/useGuestQuotations';
import { ErrorView } from '@/components/ui/ErrorView';
import { SkeletonPanel } from '@/components/ui/SkeletonPanel';
import { StateBanner } from '@/components/ui/StateBanner';
import { QuoteHistoryItem } from './QuoteHistoryItem';

export function QuoteHistoryView() {
  const { quotations, loading, error, reload, saveQuotationEmail } = useGuestQuotations();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--brand-border)] pb-4 print:hidden">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--brand-text)]">My Quotations</h1>
          <p className="text-xs sm:text-sm text-[var(--brand-muted)] mt-0.5">
            Track submitted quote requests and download official quotations from this browser session.
          </p>
        </div>
        <Link
          href="/quote"
          className="sd-compact min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[var(--brand-primary)] text-white text-xs font-semibold hover:bg-[var(--brand-primary-hover)] inline-flex items-center"
        >
          Back to Quote Catalogue
        </Link>
      </div>

      {loading ? (
        <SkeletonPanel variant="table" label="Loading quotation history" />
      ) : error ? (
        <ErrorView message={error} onRetry={reload} />
      ) : quotations.length === 0 ? (
        <StateBanner
          tone="empty"
          message="No quotation requests found for this browser session yet."
          action={
            <Link href="/quote" className="sd-compact px-3 py-1.5 rounded-lg bg-[var(--brand-primary)] text-white text-xs font-semibold">
              Start a Quote
            </Link>
          }
        />
      ) : (
        <ul className="divide-y divide-[var(--brand-border)] border border-[var(--brand-border)] rounded-xl bg-white">
          {quotations.map((q) => (
            <QuoteHistoryItem
              key={q.id}
              quotation={q}
              expanded={expandedId === q.id}
              onToggle={() => setExpandedId(expandedId === q.id ? null : q.id)}
              onSaveEmail={saveQuotationEmail}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
