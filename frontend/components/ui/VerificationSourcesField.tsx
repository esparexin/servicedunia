'use client';

import { FormTextarea } from '@/components/ui/FormField';

export function VerificationSourcesField({
  label = 'Verification Sources (Label | https://url per line)',
  placeholder = 'Apple Support | https://support.apple.com',
  value,
  onChange,
}: {
  label?: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <FormTextarea
      label={label}
      rows={2}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
