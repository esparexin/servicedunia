'use client';

import { useId, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

interface BaseFieldProps {
  label: string;
  hint?: string;
  error?: string;
  id?: string;
}

export const INPUT_BASE =
  'w-full min-h-[44px] bg-slate-50 border rounded-xl px-4 py-2.5 text-slate-900 text-sm focus:outline-none focus:bg-white transition-colors';

/** Shared accessible form field chrome placing hints and errors consistently below controls. */
export function FieldChrome({
  fieldId,
  label,
  required,
  hint,
  error,
  children,
}: {
  fieldId: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={fieldId} className="block text-xs font-bold text-slate-800">
        {label}
        {required && <span className="text-red-700 ml-0.5" aria-hidden="true">*</span>}
      </label>
      {children}
      {hint && (
        <p id={`${fieldId}-hint`} className="text-xs text-slate-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${fieldId}-error`} role="alert" className="text-xs font-semibold text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

/** Accessible labeled text/email/password/number input with error announcements. */
export function FormInput({
  label,
  hint,
  error,
  id,
  required,
  suggestions,
  list,
  className = '',
  ...props
}: BaseFieldProps & InputHTMLAttributes<HTMLInputElement> & { suggestions?: string[] }) {
  const autoId = useId();
  const fieldId = id || autoId;
  const listId = list || (suggestions?.length ? `${fieldId}-list` : undefined);
  const describedBy = [hint ? `${fieldId}-hint` : '', error ? `${fieldId}-error` : ''].filter(Boolean).join(' ') || undefined;

  return (
    <FieldChrome fieldId={fieldId} label={label} required={required} hint={hint} error={error}>
      <input
        id={fieldId}
        list={listId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`${INPUT_BASE} ${error ? 'border-red-400' : 'border-slate-200 focus:border-[var(--brand-primary)]'} ${className}`}
        {...props}
      />
      {suggestions && suggestions.length > 0 && (
        <datalist id={listId}>
          {suggestions.map((item) => <option key={item} value={item} />)}
        </datalist>
      )}
    </FieldChrome>
  );
}

/** Accessible labeled textarea with error announcements. */
export function FormTextarea({
  label,
  hint,
  error,
  id,
  required,
  className = '',
  ...props
}: BaseFieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const autoId = useId();
  const fieldId = id || autoId;
  const describedBy = [hint ? `${fieldId}-hint` : '', error ? `${fieldId}-error` : ''].filter(Boolean).join(' ') || undefined;

  return (
    <FieldChrome fieldId={fieldId} label={label} required={required} hint={hint} error={error}>
      <textarea
        id={fieldId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`${INPUT_BASE} ${error ? 'border-red-400' : 'border-slate-200 focus:border-[var(--brand-primary)]'} ${className}`}
        {...props}
      />
    </FieldChrome>
  );
}

/** Accessible labeled select dropdown with error announcements. */
export function FormSelect({
  label,
  hint,
  error,
  id,
  required,
  className = '',
  children,
  ...props
}: BaseFieldProps & SelectHTMLAttributes<HTMLSelectElement>) {
  const autoId = useId();
  const fieldId = id || autoId;
  const describedBy = [hint ? `${fieldId}-hint` : '', error ? `${fieldId}-error` : ''].filter(Boolean).join(' ') || undefined;

  return (
    <FieldChrome fieldId={fieldId} label={label} required={required} hint={hint} error={error}>
      <select
        id={fieldId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`${INPUT_BASE} ${error ? 'border-red-400' : 'border-slate-200 focus:border-[var(--brand-primary)]'} ${className}`}
        {...props}
      >
        {children}
      </select>
    </FieldChrome>
  );
}
