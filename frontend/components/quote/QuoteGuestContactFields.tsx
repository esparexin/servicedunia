'use client';

import type { QuoteCustomerAddressDraft } from '@servicedunia/contracts';
import { FormInput, FormTextarea } from '@/components/ui/FormField';
import { QuoteAddressFields } from './QuoteAddressFields';

interface QuoteGuestContactFieldsProps {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  customerNotes: string;
  addressDraft: QuoteCustomerAddressDraft;
  fieldErrors: Record<string, string>;
  onFieldChange: (field: 'customerName' | 'customerPhone' | 'customerEmail' | 'customerNotes', val: string) => void;
  onAddressChange: (next: QuoteCustomerAddressDraft) => void;
}

export function QuoteGuestContactFields({
  customerName,
  customerPhone,
  customerEmail,
  customerNotes,
  addressDraft,
  fieldErrors,
  onFieldChange,
  onAddressChange,
}: QuoteGuestContactFieldsProps) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <FormInput
          label="Full Name"
          required
          autoComplete="name"
          value={customerName}
          error={fieldErrors.customerName}
          onChange={(e) => onFieldChange('customerName', e.target.value)}
        />
        <FormInput
          label="Phone Number"
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          value={customerPhone}
          error={fieldErrors.customerPhone}
          onChange={(e) => onFieldChange('customerPhone', e.target.value)}
        />
        <FormInput
          label="Email (Optional)"
          type="email"
          autoComplete="email"
          value={customerEmail}
          error={fieldErrors.customerEmail}
          onChange={(e) => onFieldChange('customerEmail', e.target.value)}
        />
      </div>
      <QuoteAddressFields draft={addressDraft} onChange={onAddressChange} error={fieldErrors.customerAddress} />
      <FormTextarea
        label="Installation / Site Notes (Optional)"
        rows={2}
        value={customerNotes}
        onChange={(e) => onFieldChange('customerNotes', e.target.value)}
        placeholder="Cable run estimates, warranty terms, or delivery notes"
      />
    </div>
  );
}
