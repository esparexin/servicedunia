'use client';

import { useEffect, useState } from 'react';
import {
  rupeesToPaise,
  type AdminQuoteProductDetailResponse,
  type ResolvedProductFieldDto,
} from '@servicedunia/contracts';
import { createAdminQuoteVariant, deleteAdminQuoteVariant } from '@/lib/quote-admin-api';
import { resolveAdminProductForm } from '@/lib/quote-master-api';
import { Button } from '@/components/ui/Button';
import { FormInput, FormSelect } from '@/components/ui/FormField';

export function QuoteProductVariantSection({
  token,
  product,
  busy,
  setBusy,
  canPricingRead = true,
  canPricingWrite = true,
  canWrite = true,
  onUpdated,
  onError,
}: {
  token: string;
  product: AdminQuoteProductDetailResponse;
  busy: boolean;
  setBusy: (v: boolean) => void;
  canPricingRead?: boolean;
  canPricingWrite?: boolean;
  canWrite?: boolean;
  onUpdated: (next: AdminQuoteProductDetailResponse) => void;
  onError: (msg: string) => void;
}) {
  const [sku, setSku] = useState('');
  const [model, setModel] = useState('');
  const [offerRupees, setOfferRupees] = useState('');
  const [variantFields, setVariantFields] = useState<ResolvedProductFieldDto[]>([]);
  const [options, setOptions] = useState<Record<string, string>>({});
  const catKey = product.categories.map((c) => c.id).join(',');

  useEffect(() => {
    if (!token || (!catKey && !product.templateId)) return;
    const c = new AbortController();
    resolveAdminProductForm(token, catKey ? catKey.split(',') : [], product.templateId, c.signal)
      .then((res) => {
        if (!c.signal.aborted) {
          setVariantFields((res.fields || []).filter((f) => f.isVariantOption));
        }
      })
      .catch(() => {});
    return () => c.abort();
  }, [token, catKey, product.templateId]);

  const handleAddVariant = async () => {
    setBusy(true);
    try {
      const offer = canPricingWrite && offerRupees ? rupeesToPaise(offerRupees) : null;
      const cleanedOptions = Object.fromEntries(
        Object.entries(options).filter(([, v]) => v.trim().length > 0),
      );
      const updated = await createAdminQuoteVariant(token, product.id, {
        sku: sku.trim() || null,
        model: model.trim() || null,
        options: cleanedOptions,
        ...(canPricingWrite ? { offerPricePaise: offer, mrpPaise: offer } : {}),
      });
      onUpdated(updated);
      setSku('');
      setModel('');
      setOfferRupees('');
      setOptions({});
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Unable to add variant.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="border border-[var(--brand-border)] rounded-lg p-3 space-y-2.5">
      <h4 className="text-xs font-bold uppercase text-[var(--brand-muted)]">Variants ({product.variants.length})</h4>
      {product.variants.length > 0 && (
        <ul className="divide-y divide-[var(--brand-border-subtle)] text-xs">
          {product.variants.map((v) => {
            const optSummary = Object.entries(v.options || {})
              .filter(([, val]) => val !== undefined && val !== null && val !== '')
              .map(([k, val]) => `${k}: ${String(val)}`)
              .join(', ');
            return (
              <li key={v.id} className="py-1.5 flex items-center justify-between gap-2">
                <span>
                  {[v.model, v.sku, optSummary || null, canPricingRead && v.offerPricePaise ? `₹${(v.offerPricePaise / 100).toFixed(2)}` : null]
                    .filter(Boolean)
                    .join(' · ') || v.id}
                </span>
                {canWrite && (
                  <Button size="sm" variant="ghost" disabled={busy} onClick={() => deleteAdminQuoteVariant(token, product.id, v.id).then(onUpdated).catch((e) => onError(e.message))}>
                    Remove
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {canWrite && (
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-end">
        <FormInput label="SKU" value={sku} onChange={(e) => setSku(e.target.value)} />
        <FormInput label="Model" value={model} onChange={(e) => setModel(e.target.value)} />
        {canPricingRead && (
          <FormInput label="Offer (₹)" type="number" step="0.01" disabled={!canPricingWrite} value={offerRupees} onChange={(e) => setOfferRupees(e.target.value)} />
        )}
        {variantFields.map((field) =>
          field.options.length > 0 ? (
            <FormSelect key={field.slug} label={field.name} value={options[field.slug] || ''} onChange={(e) => setOptions((prev) => ({ ...prev, [field.slug]: e.target.value }))}>
              <option value="">Select...</option>
              {field.options.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
            </FormSelect>
          ) : (
            <FormInput key={field.slug} label={field.name} value={options[field.slug] || ''} onChange={(e) => setOptions((prev) => ({ ...prev, [field.slug]: e.target.value }))} />
          ),
        )}
        <Button size="sm" variant="secondary" disabled={busy} onClick={handleAddVariant}>+ Variant</Button>
      </div>
      )}
    </div>
  );
}
