'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { EMPTY_QUOTE_ADDRESS_DRAFT, customerEnquiryCreateSchema, parseQuoteAddressDraft, type CustomerEnquiryResponse } from '@servicedunia/contracts';
import { useQuoteBasket } from '@/hooks/useQuoteBasket';
import { fetchGuestQuotations, submitQuoteEnquiry } from '@/lib/quote-api';
import { ArrowLeftIcon } from '@/components/ui/Icons';
import { StateBanner } from '@/components/ui/StateBanner';
import { QuoteBasketStepReview } from './QuoteBasketStepReview';
import { QuoteBasketStepSubmit } from './QuoteBasketStepSubmit';

export function QuoteBasketView({ defaultUnlistedOpen = false }: { defaultUnlistedOpen?: boolean }) {
  const basket = useQuoteBasket();
  const [step, setStep] = useState<'review' | 'submit'>('review');
  const [form, setForm] = useState({ customerName: '', customerPhone: '', customerEmail: '', customerNotes: '' });
  const [addressDraft, setAddressDraft] = useState(EMPTY_QUOTE_ADDRESS_DRAFT);
  const [idempotencyKey, setIdempotencyKey] = useState(() => `qt-${Date.now().toString(36)}`);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [submitted, setSubmitted] = useState<CustomerEnquiryResponse | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchGuestQuotations(controller.signal)
      .then((res) => {
        if (controller.signal.aborted || !res.profile) return;
        const p = res.profile;
        setForm((prev) => ({
          customerName: prev.customerName || p.customerName || '',
          customerPhone: prev.customerPhone || p.customerPhone || '',
          customerEmail: prev.customerEmail || p.customerEmail || '',
          customerNotes: prev.customerNotes,
        }));
        if (p.customerAddress) {
          setAddressDraft((prev) => (prev.line1 || prev.city ? prev : {
            ...EMPTY_QUOTE_ADDRESS_DRAFT,
            line1: p.customerAddress?.line1 || '', line2: p.customerAddress?.line2 || '',
            landmark: p.customerAddress?.landmark || '', city: p.customerAddress?.city || '',
            state: p.customerAddress?.state || '', postalCode: p.customerAddress?.postalCode || '',
            country: p.customerAddress?.country || EMPTY_QUOTE_ADDRESS_DRAFT.country,
          }));
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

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
      customerName: form.customerName, customerPhone: form.customerPhone || null, customerEmail: form.customerEmail || null,
      customerAddress: addrParsed.address, customerNotes: form.customerNotes || null, idempotencyKey,
      items: basket.items.map((i) => i.itemType === 'unlisted'
        ? { itemType: 'unlisted' as const, productName: i.productName, variantModel: i.variantModel || null, unit: i.unit || 'piece', requestedSpecs: i.requestedSpecs || null, quantity: i.quantity }
        : { itemType: 'catalogue' as const, productId: i.productId!, variantId: i.variantId || null, quantity: i.quantity }),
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
      setStep('review');
      setIdempotencyKey(`qt-${Date.now().toString(36)}`);
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to submit enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-6 lg:px-8">
      <div className="mx-auto max-w-3xl space-y-5">
        <div>
          <Link href="/quote?view=all" className="sd-compact inline-flex min-h-[38px] items-center gap-1.5 text-xs font-semibold text-[var(--brand-muted)] hover:text-[var(--brand-primary)]">
            <ArrowLeftIcon /> Back to Products
          </Link>
        </div>

        {submitted ? (
          <div className="space-y-4">
            <StateBanner tone="success" message={`Quotation request ${submitted.referenceNumber} received!`} submessage={submitted.expectedResponseText ? `Expected response: ${submitted.expectedResponseText}` : undefined} />
            <div className="flex flex-wrap gap-2">
              <Link href="/quote" className="sd-compact inline-flex min-h-[42px] items-center rounded-xl border border-[var(--brand-border)] bg-white px-4 text-xs sm:text-sm font-semibold text-[var(--brand-text)]">Continue Browsing</Link>
              <Link href="/quote/history" className="sd-compact inline-flex min-h-[42px] items-center rounded-xl bg-[var(--brand-primary)] px-4 text-xs sm:text-sm font-semibold text-white hover:bg-[var(--brand-primary-hover)]">View My Quotations</Link>
            </div>
          </div>
        ) : step === 'submit' && basket.items.length > 0 ? (
          <QuoteBasketStepSubmit
            items={basket.items} totalQuantity={basket.totalQuantity}
            {...form} addressDraft={addressDraft} fieldErrors={fieldErrors} submitError={submitError} submitting={submitting}
            onFieldChange={updateField} onAddressChange={setAddressDraft}
            onBack={() => setStep('review')} onSubmit={handleSubmit}
          />
        ) : (
          <QuoteBasketStepReview
            items={basket.items} totalQuantity={basket.totalQuantity} defaultUnlistedOpen={defaultUnlistedOpen}
            onUpdateQty={basket.updateQuantity} onRemoveItem={basket.removeItem} onClearBasket={basket.clearBasket}
            onAddUnlisted={basket.addUnlistedItem} onContinue={() => setStep('submit')}
          />
        )}
      </div>
    </div>
  );
}
