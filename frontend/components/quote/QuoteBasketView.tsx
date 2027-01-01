'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { EMPTY_QUOTE_ADDRESS_DRAFT, customerEnquiryCreateSchema, parseQuoteAddressDraft, type CustomerEnquiryResponse } from '@servicedunia/contracts';
import { useQuoteBasket } from '@/hooks/useQuoteBasket';
import { submitQuoteEnquiry } from '@/lib/quote-api';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/Card';
import { ArrowLeftIcon } from '@/components/ui/Icons';
import { MobileActionBar } from '@/components/ui/MobileActionBar';
import { StateBanner } from '@/components/ui/StateBanner';
import { QuoteBasketList } from './QuoteBasketList';
import { QuoteGuestContactFields } from './QuoteGuestContactFields';
import { QuoteUnlistedSection } from './QuoteUnlistedSection';

export function QuoteBasketView({ defaultUnlistedOpen = false }: { defaultUnlistedOpen?: boolean }) {
  const basket = useQuoteBasket();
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
    if (firstAddrError) return setFieldErrors({ customerAddress: firstAddrError });
    const parsed = customerEnquiryCreateSchema.safeParse({
      customerName: form.customerName,
      customerPhone: form.customerPhone || null,
      customerEmail: form.customerEmail || null,
      customerAddress: addrParsed.address,
      customerNotes: form.customerNotes || null,
      idempotencyKey,
      items: basket.items.map((i) =>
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
      basket.clearBasket();
      setIdempotencyKey(`qt-${Date.now().toString(36)}`);
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to submit enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-3 py-4 pb-24 sm:px-6 sm:py-6 md:pb-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href="/quote" className="sd-compact inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--brand-border)] bg-white px-3 text-xs font-semibold text-[var(--brand-text)] hover:border-[var(--brand-primary)]"><ArrowLeftIcon /> Catalogue</Link>
        <Link href="/quote/history" className="sd-compact inline-flex min-h-[38px] items-center rounded-lg border border-[var(--brand-border)] bg-white px-3 text-xs font-semibold text-[var(--brand-text)] hover:border-[var(--brand-primary)]">My Quotes</Link>
      </div>

      <PageHeader title={`Your Quote Basket (${basket.totalQuantity})`} />

      {submitted ? (
        <div className="space-y-4">
          <StateBanner tone="success" message={`Quotation request ${submitted.referenceNumber} received!`} submessage={submitted.expectedResponseText ? `Expected response: ${submitted.expectedResponseText}` : undefined} />
          <div className="flex flex-wrap gap-2">
            <Link href="/quote" className="sd-compact inline-flex min-h-[40px] items-center rounded-lg border border-[var(--brand-border)] bg-white px-4 text-xs font-semibold text-[var(--brand-text)]">Continue Browsing</Link>
            <Link href="/quote/history" className="sd-compact inline-flex min-h-[40px] items-center rounded-lg bg-[var(--brand-primary)] px-4 text-xs font-semibold text-white hover:bg-[var(--brand-primary-hover)]">View My Quotations</Link>
          </div>
        </div>
      ) : (
        <>
          <QuoteUnlistedSection defaultOpen={defaultUnlistedOpen} onAdd={basket.addUnlistedItem} />
          {basket.items.length === 0 ? (
            <StateBanner tone="empty" message="Your quote basket is empty. Add catalogue products or an unlisted item above." action={<Link href="/quote" className="sd-compact inline-flex min-h-[36px] items-center rounded-lg bg-[var(--brand-primary)] px-3.5 text-xs font-semibold text-white">Browse Catalogue</Link>} />
          ) : (
            <form id="quote-enquiry-form" onSubmit={handleSubmit} className="space-y-4">
              <div className="border border-[var(--brand-border)] rounded-xl bg-white p-3.5 sm:p-4">
                <QuoteBasketList items={basket.items} onUpdateQty={basket.updateQuantity} onRemoveItem={basket.removeItem} />
              </div>
              {submitError && <StateBanner tone="error" message={submitError} />}
              <div className="border border-[var(--brand-border)] rounded-xl bg-white p-3.5 sm:p-4">
                <QuoteGuestContactFields {...form} addressDraft={addressDraft} fieldErrors={fieldErrors} onFieldChange={updateField} onAddressChange={setAddressDraft} />
              </div>
              <div className="hidden md:flex justify-end gap-2">
                <Link href="/quote" className="sd-compact inline-flex min-h-[40px] items-center rounded-lg border border-[var(--brand-border)] bg-white px-4 text-xs font-semibold text-[var(--brand-text)]">Add More Items</Link>
                <Button type="submit" variant="primary" loading={submitting}>Submit Quotation Request</Button>
              </div>
            </form>
          )}
          {basket.items.length > 0 && (
            <MobileActionBar ariaLabel="Submit quotation request">
              <Button type="submit" form="quote-enquiry-form" variant="primary" className="w-full" loading={submitting}>Submit Quotation Request ({basket.totalQuantity})</Button>
            </MobileActionBar>
          )}
        </>
      )}
    </div>
  );
}
