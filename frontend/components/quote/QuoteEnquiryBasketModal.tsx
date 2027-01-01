'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  EMPTY_QUOTE_ADDRESS_DRAFT,
  customerEnquiryCreateSchema,
  parseQuoteAddressDraft,
  type CustomerEnquiryResponse,
} from '@servicedunia/contracts';
import type { QuoteBasketItem } from '@/hooks/useQuoteBasket';
import { submitQuoteEnquiry } from '@/lib/quote-api';
import { Button } from '@/components/ui/Button';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { StateBanner } from '@/components/ui/StateBanner';
import { QuoteBasketList } from './QuoteBasketList';
import { QuoteGuestContactFields } from './QuoteGuestContactFields';

interface QuoteEnquiryBasketModalProps {
  open: boolean;
  onClose: () => void;
  items: QuoteBasketItem[];
  onUpdateQty: (id: string, qty: number) => void;
  onRemoveItem: (id: string) => void;
  onClear: () => void;
}

export function QuoteEnquiryBasketModal({
  open, onClose, items, onUpdateQty, onRemoveItem, onClear,
}: QuoteEnquiryBasketModalProps) {
  const [form, setForm] = useState({ customerName: '', customerPhone: '', customerEmail: '', customerNotes: '' });
  const [addressDraft, setAddressDraft] = useState(EMPTY_QUOTE_ADDRESS_DRAFT);
  const [idempotencyKey, setIdempotencyKey] = useState(() => `qt-${Date.now().toString(36)}`);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [submitted, setSubmitted] = useState<CustomerEnquiryResponse | null>(null);

  const updateField = (field: keyof typeof form, val: string) => {
    setForm((prev) => ({ ...prev, [field]: val }));
    setFieldErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    const addrParsed = parseQuoteAddressDraft(addressDraft);
    const firstAddrError = Object.values(addrParsed.fieldErrors).find(Boolean);
    if (firstAddrError) {
      return setFieldErrors({ customerAddress: firstAddrError });
    }
    const parsed = customerEnquiryCreateSchema.safeParse({
      customerName: form.customerName,
      customerPhone: form.customerPhone || null,
      customerEmail: form.customerEmail || null,
      customerAddress: addrParsed.address,
      customerNotes: form.customerNotes || null,
      idempotencyKey,
      items: items.map((i) =>
        i.itemType === 'unlisted'
          ? { itemType: 'unlisted' as const, productName: i.productName, variantModel: i.variantModel || null, unit: i.unit || 'piece', requestedSpecs: i.requestedSpecs || null, quantity: i.quantity }
          : { itemType: 'catalogue' as const, productId: i.productId!, variantId: i.variantId || null, quantity: i.quantity },
      ),
    });
    if (!parsed.success) {
      const nextErrs: Record<string, string> = {};
      for (const issue of parsed.error.issues) nextErrs[String(issue.path[0] || 'form')] ||= issue.message;
      return setFieldErrors(nextErrs);
    }
    setSubmitting(true);
    try {
      setSubmitted(await submitQuoteEnquiry(parsed.data));
      onClear();
      setIdempotencyKey(`qt-${Date.now().toString(36)}`);
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to submit enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog open={open} onClose={onClose} title="Your Quote Basket" maxWidthClass="max-w-2xl">
      {submitted ? (
        <div className="space-y-4">
          <StateBanner tone="success" message={`Quotation request ${submitted.referenceNumber} received!`} submessage={submitted.expectedResponseText ? `Expected response: ${submitted.expectedResponseText}` : undefined} />
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={() => { setSubmitted(null); onClose(); }}>Continue Browsing</Button>
            <Link href="/quote/history" onClick={onClose} className="inline-flex items-center px-4 py-2 rounded-lg bg-[var(--brand-primary)] text-white text-xs font-semibold hover:bg-[var(--brand-primary-hover)]">View My Quotations</Link>
          </div>
        </div>
      ) : items.length === 0 ? (
        <StateBanner tone="empty" message="Your quote basket is empty. Add hardware products or request an unlisted item." />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <QuoteBasketList items={items} onUpdateQty={onUpdateQty} onRemoveItem={onRemoveItem} />
          {submitError && <StateBanner tone="error" message={submitError} />}
          <QuoteGuestContactFields {...form} addressDraft={addressDraft} fieldErrors={fieldErrors} onFieldChange={updateField} onAddressChange={setAddressDraft} />
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit" size="sm" variant="primary" loading={submitting}>Submit Quotation Request</Button>
          </div>
        </form>
      )}
    </ModalDialog>
  );
}
