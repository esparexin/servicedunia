'use client';

import type { FormEvent } from 'react';
import type { QuoteCustomerAddressDraft } from '@servicedunia/contracts';
import type { QuoteBasketItem } from '@/hooks/useQuoteBasket';
import { Button } from '@/components/ui/Button';
import { ArrowLeftIcon } from '@/components/ui/Icons';
import { MobileActionBar } from '@/components/ui/MobileActionBar';
import { StateBanner } from '@/components/ui/StateBanner';
import { QuoteGuestContactFields } from './QuoteGuestContactFields';

interface QuoteBasketStepSubmitProps {
  items: QuoteBasketItem[];
  totalQuantity: number;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  customerNotes: string;
  addressDraft: QuoteCustomerAddressDraft;
  fieldErrors: Record<string, string>;
  submitError: string;
  submitting: boolean;
  onFieldChange: (field: 'customerName' | 'customerPhone' | 'customerEmail' | 'customerNotes', val: string) => void;
  onAddressChange: (next: QuoteCustomerAddressDraft) => void;
  onBack: () => void;
  onSubmit: (e: FormEvent) => void;
}

/** Step 2 of Quote Cart: compact order summary, customer contact details, and submit CTA. */
export function QuoteBasketStepSubmit({
  items, totalQuantity, customerName, customerPhone, customerEmail, customerNotes,
  addressDraft, fieldErrors, submitError, submitting,
  onFieldChange, onAddressChange, onBack, onSubmit,
}: QuoteBasketStepSubmitProps) {
  return (
    <form id="quote-enquiry-form" onSubmit={onSubmit} className="space-y-4">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--brand-border)] pb-2.5">
        <button
          type="button"
          onClick={onBack}
          disabled={submitting}
          className="sd-compact inline-flex min-h-[40px] items-center gap-1.5 text-xs sm:text-sm font-semibold text-[var(--brand-primary)] hover:underline"
        >
          <ArrowLeftIcon className="w-4 h-4 shrink-0" />
          <span>Back to Cart</span>
        </button>
        <span className="text-xs font-medium text-[var(--brand-muted)]">Step 2 of 2 · Confirm &amp; Submit</span>
      </div>

      <details className="rounded-xl border border-[var(--brand-border)] bg-white px-3.5 py-2.5 text-xs">
        <summary className="flex cursor-pointer list-none items-center justify-between font-semibold text-[var(--brand-text)] select-none">
          <span>Items in Request ({totalQuantity} {totalQuantity === 1 ? 'unit' : 'units'})</span>
          <span className="text-[var(--brand-primary)]">View list</span>
        </summary>
        <ul className="mt-2 divide-y divide-[var(--brand-border-subtle)] border-t border-[var(--brand-border-subtle)] pt-1.5">
          {items.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-2 py-1.5">
              <span className="truncate font-medium text-[var(--brand-text)]">{item.productName}</span>
              <span className="shrink-0 tabular-nums text-[var(--brand-muted)]">
                {item.quantity} {item.unit}
              </span>
            </li>
          ))}
        </ul>
      </details>

      {submitError && <StateBanner tone="error" message={submitError} />}

      <div className="rounded-xl border border-[var(--brand-border)] bg-white p-3.5 sm:p-4">
        <QuoteGuestContactFields
          customerName={customerName}
          customerPhone={customerPhone}
          customerEmail={customerEmail}
          customerNotes={customerNotes}
          addressDraft={addressDraft}
          fieldErrors={fieldErrors}
          onFieldChange={onFieldChange}
          onAddressChange={onAddressChange}
        />
      </div>

      <div className="hidden md:flex items-center justify-between gap-3 pt-1">
        <Button type="button" variant="outline" disabled={submitting} onClick={onBack}>
          &larr; Back
        </Button>
        <Button type="submit" variant="primary" loading={submitting}>
          Submit Quote Request ({totalQuantity})
        </Button>
      </div>

      <MobileActionBar ariaLabel="Submit quotation request">
        <Button type="submit" form="quote-enquiry-form" variant="primary" className="w-full" loading={submitting}>
          Submit Quote Request ({totalQuantity})
        </Button>
      </MobileActionBar>
    </form>
  );
}
