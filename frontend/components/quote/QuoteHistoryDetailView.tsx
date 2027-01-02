'use client';

import { useState } from 'react';
import Link from 'next/link';
import { QUOTE_ITEM_TYPE } from '@servicedunia/contracts';
import { useGuestQuotations } from '@/hooks/useGuestQuotations';
import { getGuestQuotationPdfUrl } from '@/lib/quote-api';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/Card';
import { ErrorView } from '@/components/ui/ErrorView';
import { ArrowLeftIcon } from '@/components/ui/Icons';
import { MobileActionBar } from '@/components/ui/MobileActionBar';
import { SkeletonPanel } from '@/components/ui/SkeletonPanel';
import { StateBanner } from '@/components/ui/StateBanner';
import { QuoteDocumentView } from './QuoteDocumentView';

export function QuoteHistoryDetailView({ id }: { id: string }) {
  const { quotations, loading, error, reload, saveQuotationEmail } = useGuestQuotations();
  const quotation = quotations.find((q) => q.id === id) || null;
  const [emailDraft, setEmailDraft] = useState<string | null>(null);
  const [savingEmail, setSavingEmail] = useState(false);
  const emailValue = emailDraft ?? quotation?.customerEmail ?? '';

  return (
    <div className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-6 lg:px-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link href="/quote/history" className="sd-compact inline-flex min-h-[38px] items-center gap-1.5 text-xs font-semibold text-[var(--brand-muted)] hover:text-[var(--brand-primary)]">
          <ArrowLeftIcon /> Back to Quotation History
        </Link>
        {quotation?.issuedDocument && (
          <div className="hidden md:flex items-center gap-2">
            <a
              href={getGuestQuotationPdfUrl(quotation.id)}
              target="_blank"
              rel="noopener noreferrer"
              className="sd-compact min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--brand-primary)] text-xs font-semibold text-[var(--brand-primary)] hover:bg-[var(--brand-primary-light)] inline-flex items-center"
            >
              Download PDF
            </a>
            <Button type="button" size="sm" variant="ghost" onClick={() => window.print()}>Print</Button>
          </div>
        )}
      </div>

      {loading ? (
        <SkeletonPanel variant="detail" label="Loading quotation document" />
      ) : error ? (
        <ErrorView message={error} onRetry={reload} />
      ) : !quotation ? (
        <StateBanner
          tone="empty"
          message="Quotation not found for this guest browser session."
          action={
            <Link
              href="/quote/history"
              className="sd-compact inline-flex min-h-[36px] items-center rounded-lg bg-[var(--brand-primary)] px-3.5 text-xs font-semibold text-white"
            >
              Back to Quotation History
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          <PageHeader title={`Quotation ${quotation.referenceNumber}`} subtitle={`${quotation.status.toUpperCase()} · ${new Date(quotation.createdAt).toLocaleDateString('en-IN')}`} />

          {quotation.issuedDocument ? (
            <QuoteDocumentView quotation={quotation.issuedDocument} />
          ) : (
            <div className="space-y-3 border border-[var(--brand-border)] rounded-xl bg-white p-4">
              <StateBanner tone="info" message="Pricing confirmation is in progress. No official total is issued yet." submessage={quotation.expectedResponseText ? `Expected response: ${quotation.expectedResponseText}` : undefined} />
              <ul className="divide-y divide-[var(--brand-border-subtle)] text-xs sm:text-sm">
                {quotation.requestedItems.map((item) => (
                  <li key={item.id} className="py-2 flex justify-between gap-2">
                    <span className="font-medium">{item.productName}{item.itemType === QUOTE_ITEM_TYPE.UNLISTED ? ' [Unlisted]' : ''}</span>
                    <span className="text-[var(--brand-muted)] shrink-0">{item.quantity} {item.unit} · Price Awaited</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setSavingEmail(true);
              try {
                await saveQuotationEmail(quotation.id, emailValue.trim() || null);
                setEmailDraft(null);
              } finally {
                setSavingEmail(false);
              }
            }}
            className="flex flex-wrap items-end gap-2 border border-[var(--brand-border)] rounded-xl bg-white p-3.5 print:hidden"
          >
            <label className="text-xs font-medium text-[var(--brand-muted)] flex-1 min-w-[200px]">
              Contact Email
              <input
                name={`email-${quotation.id}`}
                type="email"
                value={emailValue}
                onChange={(e) => setEmailDraft(e.target.value)}
                placeholder="name@example.com"
                className="mt-1 block w-full min-h-[42px] border border-[var(--brand-border)] rounded-lg px-3 text-base sm:text-sm text-[var(--brand-text)]"
              />
            </label>
            <Button type="submit" size="sm" variant="secondary" loading={savingEmail}>Update Email</Button>
          </form>
        </div>
      )}

      {quotation && (
        <MobileActionBar ariaLabel="Quotation actions">
          {quotation.issuedDocument ? (
            <>
              <a
                href={getGuestQuotationPdfUrl(quotation.id)}
                target="_blank"
                rel="noopener noreferrer"
                className="sd-compact flex-1 min-h-[42px] px-3 rounded-lg bg-[var(--brand-primary)] text-xs font-semibold text-white inline-flex items-center justify-center"
              >
                Download PDF
              </a>
              <Button type="button" size="sm" variant="outline" onClick={() => window.print()}>Print</Button>
            </>
          ) : (
            <Link href="/quote?view=all" className="sd-compact w-full min-h-[42px] rounded-lg bg-[var(--brand-primary)] text-xs font-semibold text-white inline-flex items-center justify-center">Browse Products</Link>
          )}
        </MobileActionBar>
      )}
    </div>
  );
}
