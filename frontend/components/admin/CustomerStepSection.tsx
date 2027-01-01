'use client';

import type { FormEvent } from 'react';
import type { CustomerDto } from '@servicedunia/contracts';
import { Button } from '@/components/ui/Button';
import { FormInput } from '@/components/ui/FormField';
import { SearchFilterBar } from '@/components/ui/SearchFilterBar';

export interface CustomerIntakeValues {
  name: string;
  phone: string;
  email: string;
  emailConfirmedWithCustomer: boolean;
}

export function CustomerStepSection({
  showNewCustomer,
  customerQuery,
  matches,
  custForm,
  fieldErrors,
  busy,
  onToggleNew,
  onQueryChange,
  onSelectCustomer,
  onChangeForm,
  onClearError,
  onValidateField,
  onSubmitNew,
}: {
  showNewCustomer: boolean;
  customerQuery: string;
  matches: CustomerDto[];
  custForm: CustomerIntakeValues;
  fieldErrors: Record<string, string>;
  busy: boolean;
  onToggleNew: () => void;
  onQueryChange: (q: string) => void;
  onSelectCustomer: (c: CustomerDto) => void;
  onChangeForm: (updater: (prev: CustomerIntakeValues) => CustomerIntakeValues) => void;
  onClearError: (field: string) => void;
  onValidateField?: (field: string) => void;
  onSubmitNew: (e: FormEvent) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-bold text-[var(--brand-primary)]">
          {showNewCustomer ? '1. New Customer' : '1. Select Customer'}
        </p>
        <Button size="sm" variant="secondary" className="shrink-0" onClick={onToggleNew}>
          {showNewCustomer ? 'Search Existing' : '+ New Customer'}
        </Button>
      </div>
      {!showNewCustomer ? (
        <>
          <SearchFilterBar
            query={customerQuery}
            onQueryChange={onQueryChange}
            placeholder="Search by customer name, phone, or email..."
            searchLabel="Search customer for Job Sheet"
          />
          <div className="divide-y divide-[var(--brand-border)] border border-[var(--brand-border)] rounded-lg bg-[var(--brand-surface)] max-h-56 overflow-y-auto">
            {matches.map((c) => (
              <button
                key={c._id}
                type="button"
                onClick={() => onSelectCustomer(c)}
                className="sd-compact w-full text-left px-3 py-2 hover:bg-[var(--brand-primary-light)] transition-colors flex items-center justify-between gap-2"
              >
                <span className="font-semibold text-[var(--brand-primary)] text-sm truncate">{c.name}</span>
                <span className="text-xs text-[var(--brand-muted)] truncate">{c.phone} · {c.email}</span>
              </button>
            ))}
          </div>
        </>
      ) : (
        <form onSubmit={onSubmitNew} noValidate className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
          <FormInput label="Customer Name" required placeholder="e.g. Balaji" error={fieldErrors.name} value={custForm.name}
            onBlur={() => onValidateField?.('name')} onChange={(e) => { onClearError('name'); onChangeForm((f) => ({ ...f, name: e.target.value })); }} />
          <FormInput label="Mobile Number" type="tel" inputMode="tel" autoComplete="tel" required placeholder="10-digit mobile (+91 / 0)" error={fieldErrors.phone}
            value={custForm.phone} onBlur={() => onValidateField?.('phone')} onChange={(e) => { onClearError('phone'); onChangeForm((f) => ({ ...f, phone: e.target.value })); }} />
          <FormInput label="Email Address" type="email" autoComplete="email" required placeholder="customer@example.com" error={fieldErrors.email}
            value={custForm.email} onBlur={() => onValidateField?.('email')} onChange={(e) => { onClearError('email'); onChangeForm((f) => ({ ...f, email: e.target.value })); }} />
          <label className="sd-compact col-span-full flex items-center gap-2 text-xs font-semibold text-[var(--brand-text)] cursor-pointer">
            <input
              type="checkbox"
              required
              checked={custForm.emailConfirmedWithCustomer}
              onChange={(e) => { onClearError('emailConfirmedWithCustomer'); onChangeForm((f) => ({ ...f, emailConfirmedWithCustomer: e.target.checked })); }}
            />
            <span>Confirmed email address directly with the customer</span>
          </label>
          {fieldErrors.emailConfirmedWithCustomer && (
            <p role="alert" className="col-span-full text-xs font-semibold text-[var(--brand-error)]">{fieldErrors.emailConfirmedWithCustomer}</p>
          )}
          <div className="col-span-full pt-1">
            <Button type="submit" className="w-full sm:w-auto" loading={busy}>Register &amp; Select Customer</Button>
          </div>
        </form>
      )}
    </div>
  );
}
