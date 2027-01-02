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
        id="quote-customer-name"
        name="customerName"
        type="text"
        label="Full Name"
        required
        autoComplete="section-quote name"
        enterKeyHint="next"
        value={customerName}
        error={fieldErrors.customerName}
        onChange={(e) => onFieldChange('customerName', e.target.value)}
      />
      <FormInput
        id="quote-customer-phone"
        name="customerPhone"
        type="tel"
        label="Phone Number (Optional)"
        autoComplete="section-quote tel-national"
        inputMode="tel"
        enterKeyHint="next"
        value={customerPhone}
        error={fieldErrors.customerPhone}
        onChange={(e) => onFieldChange('customerPhone', e.target.value)}
      />
      <FormInput
        id="quote-customer-email"
        name="customerEmail"
        type="email"
        label="Email (Optional)"
        autoComplete="section-quote email"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        enterKeyHint="done"
        value={customerEmail}
        error={fieldErrors.customerEmail}
        onChange={(e) => onFieldChange('customerEmail', e.target.value)}
      />
    </div>
  );
}
