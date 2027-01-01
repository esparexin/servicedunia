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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold text-slate-700">
          {showNewCustomer ? '1. Register a new customer' : '1. Search existing customer before registering a new one'}
        </p>
        <Button size="sm" variant="secondary" onClick={onToggleNew}>
          {showNewCustomer ? 'Back to Search' : '+ New Customer'}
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-60 overflow-y-auto">
            {matches.map((c) => (
              <button
                key={c._id}
                type="button"
                onClick={() => onSelectCustomer(c)}
                className="text-left p-3 rounded-xl border border-[var(--brand-border)] hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary-light)] transition-colors"
              >
                <p className="font-bold text-[var(--brand-primary)] text-sm">{c.name}</p>
                <p className="text-xs text-[var(--brand-muted)]">{c.phone} · {c.email}</p>
              </button>
            ))}
          </div>
        </>
      ) : (
        <form onSubmit={onSubmitNew} noValidate className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-[var(--brand-border)]">
          <FormInput label="Customer Name" required placeholder="e.g. Balaji" error={fieldErrors.name} value={custForm.name} onBlur={() => onValidateField?.('name')} onChange={(e) => { onClearError('name'); onChangeForm((f) => ({ ...f, name: e.target.value })); }} />
          <FormInput label="Mobile Number" type="tel" inputMode="tel" autoComplete="tel" required placeholder="10-digit mobile (+91 / 0)" error={fieldErrors.phone} value={custForm.phone} onBlur={() => onValidateField?.('phone')} onChange={(e) => { onClearError('phone'); onChangeForm((f) => ({ ...f, phone: e.target.value })); }} />
          <FormInput label="Email Address" type="email" autoComplete="email" required placeholder="customer@example.com" error={fieldErrors.email} value={custForm.email} onBlur={() => onValidateField?.('email')} onChange={(e) => { onClearError('email'); onChangeForm((f) => ({ ...f, email: e.target.value })); }} />
          <label className="col-span-full flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              required
              checked={custForm.emailConfirmedWithCustomer}
              onChange={(e) => { onClearError('emailConfirmedWithCustomer'); onChangeForm((f) => ({ ...f, emailConfirmedWithCustomer: e.target.checked })); }}
            />
            <span>Confirmed email address directly with the customer</span>
          </label>
          {fieldErrors.emailConfirmedWithCustomer && (
            <p role="alert" className="col-span-full text-xs font-semibold text-red-700">{fieldErrors.emailConfirmedWithCustomer}</p>
          )}
          <div className="col-span-full">
            <Button type="submit" size="sm" loading={busy}>Register &amp; Select Customer</Button>
          </div>
        </form>
      )}
    </div>
  );
}
