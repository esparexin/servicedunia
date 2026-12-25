'use client';

import { useId, useState, type InputHTMLAttributes } from 'react';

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
    <div className="space-y-1.5">
      <label htmlFor={fieldId} className="block text-xs font-bold text-slate-800">
        {label}
        {required && <span className="text-red-700 ml-0.5" aria-hidden="true">*</span>}
      </label>
      {hint && (
        <p id={`${fieldId}-hint`} className="text-xs text-slate-500">
          {hint}
        </p>
      )}
      <div className="relative flex items-center">
        <input
          id={fieldId}
          type={visible ? 'text' : 'password'}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`w-full bg-slate-50 border rounded-xl pl-4 pr-16 py-2.5 text-slate-900 text-sm focus:outline-none focus:bg-white transition-colors ${error ? 'border-red-400' : 'border-slate-200 focus:border-[var(--brand-primary)]'} ${className}`}
          {...props}
        />
        <button
          type="button"
          aria-pressed={visible}
          aria-label={visible ? 'Hide password' : 'Show password'}
          onClick={() => setVisible((prev) => !prev)}
          className="absolute right-1.5 min-h-[44px] min-w-[44px] px-2 inline-flex items-center justify-center text-xs font-semibold text-[var(--brand-primary)] hover:underline rounded-lg"
        >
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>
      {error && (
        <p id={`${fieldId}-error`} role="alert" className="text-xs font-semibold text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
