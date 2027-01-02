'use client';

import { useState, type FormEvent } from 'react';
import {
  PRICING_DISCOUNT_TYPES,
  QUOTE_ITEM_PRICING_STATUS,
  rupeesToPaise,
  type AdminQuotationDetail,
  type AdminQuotationItemsResolve,
  type PricingDiscountType,
} from '@servicedunia/contracts';
import { Button } from '@/components/ui/Button';
import { FormInput, FormSelect } from '@/components/ui/FormField';
import { StateBanner } from '@/components/ui/StateBanner';

interface DraftItemPrice {
  action: 'quote' | 'not_available';
  mrpRupees: string;
  offerRupees: string;
  discountType: PricingDiscountType;
  discountValue: string;
}

export function QuotePriceResolveForm({
  quotation,
  onSubmit,
}: {
  quotation: AdminQuotationDetail;
  onSubmit: (payload: AdminQuotationItemsResolve) => Promise<void>;
}) {
  const awaitedItems = quotation.items.filter((i) => i.pricingStatus === QUOTE_ITEM_PRICING_STATUS.PRICE_AWAITED);
  const [drafts, setDrafts] = useState<Record<string, DraftItemPrice>>(() =>
    Object.fromEntries(
      awaitedItems.map((i) => [
        i.id,
        { action: 'quote', mrpRupees: '', offerRupees: '', discountType: PRICING_DISCOUNT_TYPES.NONE, discountValue: '' },
      ]),
    ),
  );
  const [expectedResponseText, setExpectedResponseText] = useState(quotation.expectedResponseText || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (awaitedItems.length === 0) return null;

  const setItemDraft = (itemId: string, patch: Partial<DraftItemPrice>) =>
    setDrafts((prev) => ({ ...prev, [itemId]: { ...prev[itemId], ...patch } }));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const items: AdminQuotationItemsResolve['items'] = [];
      for (const item of awaitedItems) {
        const d = drafts[item.id];
        if (d.action === 'not_available') {
          items.push({ itemId: item.id, action: 'not_available' });
          continue;
        }
        const offerPaise = rupeesToPaise(d.offerRupees);
        const mrpPaise = d.mrpRupees ? rupeesToPaise(d.mrpRupees) : offerPaise;
        if (!Number.isFinite(offerPaise) || offerPaise <= 0) {
          throw new Error(`Enter a valid offer price for "${item.productName}".`);
        }
        items.push({
          itemId: item.id,
          action: 'quote',
          mrpPaise,
          offerPricePaise: offerPaise,
          discountType: d.discountType,
          discountValue:
            d.discountType === 'fixed'
              ? rupeesToPaise(d.discountValue || '0')
              : d.discountType === 'percentage'
                ? Math.round(Number(d.discountValue || '0'))
                : 0,
        });
      }
      setSaving(true);
      await onSubmit({ items, expectedResponseText: expectedResponseText.trim() || null });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to resolve pending item pricing.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="border border-[var(--brand-warning-border)] bg-[var(--brand-warning-bg)]/40 rounded-xl p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--brand-text)]">
          Resolve Price-Awaited Items ({awaitedItems.length})
        </h3>
      </div>
      {error && <StateBanner tone="error" message={error} />}
      <div className="space-y-3">
        {awaitedItems.map((item) => {
          const d = drafts[item.id];
          return (
            <div key={item.id} className="bg-white border border-[var(--brand-border)] rounded-lg p-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[var(--brand-text)]">
                  {item.productName} · Qty {item.quantity} {item.unit}
                </span>
                <select
                  aria-label={`Action for ${item.productName}`}
                  value={d.action}
                  onChange={(e) => setItemDraft(item.id, { action: e.target.value as 'quote' | 'not_available' })}
                  className="sd-compact sd-select h-8 border border-[var(--brand-border)] rounded px-2 text-xs font-semibold"
                >
                  <option value="quote">Confirm Price</option>
                  <option value="not_available">Mark Not Available</option>
                </select>
              </div>
              {d.action === 'quote' && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <FormInput label="Offer Price (₹)" type="number" step="0.01" min="0" value={d.offerRupees} onChange={(e) => setItemDraft(item.id, { offerRupees: e.target.value })} />
                  <FormInput label="MRP (₹)" type="number" step="0.01" min="0" value={d.mrpRupees} onChange={(e) => setItemDraft(item.id, { mrpRupees: e.target.value })} />
                  <FormSelect label="Discount Type" value={d.discountType} onChange={(e) => setItemDraft(item.id, { discountType: e.target.value as PricingDiscountType })}>
                    <option value="none">None</option>
                    <option value="fixed">Fixed (₹)</option>
                    <option value="percentage">Percent (%)</option>
                  </FormSelect>
                  <FormInput label="Discount Value" type="number" min="0" disabled={d.discountType === 'none'} value={d.discountValue} onChange={(e) => setItemDraft(item.id, { discountValue: e.target.value })} />
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="flex-1 min-w-[200px]">
          <FormInput label="Expected Response Note" value={expectedResponseText} onChange={(e) => setExpectedResponseText(e.target.value)} />
        </div>
        <Button type="submit" size="sm" variant="primary" loading={saving}>Save Pricing &amp; Issue Revision</Button>
      </div>
    </form>
  );
}
