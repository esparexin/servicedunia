'use client';

import { useState } from 'react';
import { QUOTE_ITEM_TYPE, type GuestQuotationDetail } from '@servicedunia/contracts';
import { getGuestQuotationPdfUrl } from '@/lib/quote-api';
import { Button } from '@/components/ui/Button';
import { StateBanner } from '@/components/ui/StateBanner';
import { QuoteDocumentView } from './QuoteDocumentView';

interface QuoteHistoryItemProps {
  quotation: GuestQuotationDetail;
  expanded: boolean;
  onToggle: () => void;
  onSaveEmail: (id: string, email: string | null) => Promise<unknown>;
}

export function QuoteHistoryItem({ quotation, expanded, onToggle, onSaveEmail }: QuoteHistoryItemProps) {
  const [emailInput, setEmailInput] = useState(quotation.customerEmail || '');
  const [savingEmail, setSavingEmail] = useState(false);

  return (
    <li className="p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-[var(--brand-text)]">{quotation.referenceNumber}</span>
            <span className="text-[11px] font-semibold uppercase text-[var(--brand-primary)]">{quotation.status}</span>
          </div>
          <p className="text-xs text-[var(--brand-muted)]">
            {quotation.requestedItems.length} item(s) · {new Date(quotation.createdAt).toLocaleDateString('en-IN')}
            {quotation.expectedResponseText ? ` · Expected: ${quotation.expectedResponseText}` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          {quotation.issuedDocument && (
            <>
              <a
                href={getGuestQuotationPdfUrl(quotation.id)}
                target="_blank"
                rel="noopener noreferrer"
                className="sd-compact min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--brand-primary)] text-xs font-semibold text-[var(--brand-primary)] hover:bg-[var(--brand-primary-light)] inline-flex items-center"
              >
                Download PDF
              </a>
              <Button type="button" size="sm" variant="ghost" onClick={() => window.print()}>Print</Button>
            </>
          )}
          <Button type="button" size="sm" variant="secondary" onClick={onToggle}>
            {expanded ? 'Hide' : 'Details'}
          </Button>
        </div>
      </div>

      {expanded && (
        <div className="space-y-3 pt-2 border-t border-[var(--brand-border-subtle)]">
          {quotation.issuedDocument ? (
            <QuoteDocumentView quotation={quotation.issuedDocument} />
          ) : (
            <div className="space-y-2 text-xs">
              <StateBanner tone="info" message="Pricing confirmation is in progress. No official total is issued yet." />
              <ul className="divide-y divide-[var(--brand-border-subtle)]">
                {quotation.requestedItems.map((item) => (
                  <li key={item.id} className="py-1.5 flex justify-between gap-2">
                    <span>{item.productName} {item.itemType === QUOTE_ITEM_TYPE.UNLISTED ? '[Unlisted]' : ''}</span>
                    <span className="font-semibold text-[var(--brand-muted)]">{item.quantity} {item.unit} · Price Awaited</span>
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
                await onSaveEmail(quotation.id, emailInput.trim() || null);
              } finally {
                setSavingEmail(false);
              }
            }}
            className="flex flex-wrap items-end gap-2 pt-2 print:hidden"
          >
            <label className="text-xs font-medium text-[var(--brand-muted)]">
              Contact Email
              <input
                name={`email-${quotation.id}`}
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="name@example.com"
                className="ml-2 h-9 border border-[var(--brand-border)] rounded-lg px-2.5 text-xs text-[var(--brand-text)]"
              />
            </label>
            <Button type="submit" size="sm" variant="ghost" loading={savingEmail}>Update Email</Button>
          </form>
        </div>
      )}
    </li>
  );
}
