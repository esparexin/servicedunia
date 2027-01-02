'use client';

import Link from 'next/link';
import { useGuestQuotations } from '@/hooks/useGuestQuotations';
import { useQuoteBasket } from '@/hooks/useQuoteBasket';
import { PageHeader } from '@/components/ui/Card';
import { ErrorView } from '@/components/ui/ErrorView';
import { ArrowLeftIcon } from '@/components/ui/Icons';
import { SkeletonPanel } from '@/components/ui/SkeletonPanel';
import { StateBanner } from '@/components/ui/StateBanner';
import { QuoteFixedFooter } from './QuoteFixedFooter';
import { QuoteHistoryItem } from './QuoteHistoryItem';

export function QuoteHistoryView() {
  const { quotations, loading, error, reload } = useGuestQuotations();
  const { totalQuantity, isMounted } = useQuoteBasket();

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-5">
      <div className="flex items-center justify-between gap-2">
        <Link href="/quote" className="sd-compact inline-flex min-h-[38px] items-center gap-1.5 text-xs font-semibold text-[var(--brand-muted)] hover:text-[var(--brand-primary)]">
          <ArrowLeftIcon /> Quote Catalogue
        </Link>
      </div>

      <PageHeader title="Quotation History" />

      {loading ? (
        <SkeletonPanel variant="table" label="Loading quotation history" />
      ) : error ? (
        <ErrorView message={error} onRetry={reload} />
      ) : quotations.length === 0 ? (
        <StateBanner
          tone="empty"
          message="No quotation requests found for this browser session yet."
          action={<Link href="/quote?view=all" className="sd-compact px-3 py-1.5 rounded-lg bg-[var(--brand-primary)] text-white text-xs font-semibold">Request Quotation</Link>}
        />
      ) : (
        <ul className="divide-y divide-[var(--brand-border)] border border-[var(--brand-border)] rounded-xl bg-white">
          {quotations.map((q) => (
            <QuoteHistoryItem key={q.id} quotation={q} />
          ))}
        </ul>
      )}

      <QuoteFixedFooter variant="history" totalQuantity={totalQuantity} isMounted={isMounted} />
    </div>
  );
}
