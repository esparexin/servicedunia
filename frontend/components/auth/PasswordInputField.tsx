'use client';

import { useId, useState, type InputHTMLAttributes } from 'react';
import { FieldChrome, INPUT_BASE } from '@/components/ui/FormField';

interface PasswordInputFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  error?: string;
  hint?: string;
}

/** Accessible password input with WCAG-compliant Show/Hide toggle preserving paste and autofill. */
export function PasswordInputField({
  label,
  error,
  hint,
  id,
  required,
  className = '',
  ...props
}: PasswordInputFieldProps) {
  const [visible, setVisible] = useState(false);
  const autoId = useId();
  const fieldId = id || autoId;
  const describedBy = [hint ? `${fieldId}-hint` : '', error ? `${fieldId}-error` : ''].filter(Boolean).join(' ') || undefined;

  return (
    <FieldChrome fieldId={fieldId} label={label} required={required} hint={hint} error={error}>
      <div className="relative flex items-center">
        <input
          id={fieldId}
          type={visible ? 'text' : 'password'}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`${INPUT_BASE} flex-1 min-w-0 pr-16 ${error ? 'border-[var(--brand-error)]' : 'border-[var(--brand-border)] focus:border-[var(--brand-primary)]'} ${className}`}
          {...props}
        />
        <button
          type="button"
          aria-pressed={visible}
          aria-label={visible ? 'Hide password' : 'Show password'}
          onClick={() => setVisible((prev) => !prev)}
          className="sd-compact absolute right-1.5 min-h-[36px] min-w-[36px] px-2 inline-flex items-center justify-center text-xs font-semibold text-[var(--brand-primary)] hover:underline rounded-md"
        >
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>
    </FieldChrome>
  );
}
