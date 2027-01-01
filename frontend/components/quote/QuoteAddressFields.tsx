'use client';

import type { QuoteCustomerAddressDraft } from '@servicedunia/contracts';
import { FormInput } from '@/components/ui/FormField';

interface QuoteAddressFieldsProps {
  draft: QuoteCustomerAddressDraft;
  onChange: (next: QuoteCustomerAddressDraft) => void;
  error?: string;
}

export function QuoteAddressFields({ draft, onChange, error }: QuoteAddressFieldsProps) {
  const setField = (key: keyof QuoteCustomerAddressDraft, val: string) =>
    onChange({ ...draft, [key]: val });

  return (
    <fieldset className="space-y-2.5 border border-[var(--brand-border)] rounded-lg p-3">
      <legend className="text-xs font-semibold text-[var(--brand-text)] px-1">
        Delivery / Site Address (Optional)
      </legend>
      {error && <p className="text-xs font-semibold text-[var(--brand-error)]">{error}</p>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <FormInput
          label="Address Line 1"
          autoComplete="address-line1"
          value={draft.line1}
          onChange={(e) => setField('line1', e.target.value)}
          placeholder="Door no, street, building"
        />
        <FormInput
          label="Address Line 2 / Landmark"
          autoComplete="address-line2"
          value={draft.line2}
          onChange={(e) => setField('line2', e.target.value)}
          placeholder="Optional"
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <FormInput
          label="City"
          autoComplete="address-level2"
          value={draft.city}
          onChange={(e) => setField('city', e.target.value)}
          placeholder="Macherla"
        />
        <FormInput
          label="State"
          autoComplete="address-level1"
          value={draft.state}
          onChange={(e) => setField('state', e.target.value)}
          placeholder="Andhra Pradesh"
        />
        <FormInput
          label="Postal Code"
          autoComplete="postal-code"
          inputMode="numeric"
          value={draft.postalCode}
          onChange={(e) => setField('postalCode', e.target.value)}
          placeholder="522426"
        />
      </div>
    </fieldset>
  );
}
