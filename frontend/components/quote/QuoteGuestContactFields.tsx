'use client';

import { FormInput } from '@/components/ui/FormField';

interface QuoteGuestContactFieldsProps {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  fieldErrors: Record<string, string>;
  onFieldChange: (field: 'customerName' | 'customerPhone' | 'customerEmail', val: string) => void;
}

export function QuoteGuestContactFields({
  customerName,
  customerPhone,
  customerEmail,
  fieldErrors,
  onFieldChange,
}: QuoteGuestContactFieldsProps) {
  return (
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
  );
}
