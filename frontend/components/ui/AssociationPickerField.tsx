'use client';

import { useId, useState } from 'react';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';

export interface AssociationOption {
  value: string;
  label: string;
  hint?: string;
}

/** Searchable multi-select association checklist using centralized brand design tokens. */
export function AssociationPickerField({
  label,
  placeholder = 'Filter options...',
  options,
  selected,
  onChange,
}: {
  label: string;
  placeholder?: string;
  options: AssociationOption[];
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  const [filter, setFilter] = useState('');
  const debouncedFilter = useDebouncedValue(filter);
  const filterId = useId();
  const needle = debouncedFilter.trim().toLowerCase();
  const visible = needle
    ? options.filter((o) => o.label.toLowerCase().includes(needle) || (o.hint && o.hint.toLowerCase().includes(needle)))
    : options;

  const toggle = (val: string) =>
    onChange(selected.includes(val) ? selected.filter((item) => item !== val) : [...selected, val]);

  return (
    <fieldset className="space-y-1.5 bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-lg p-2.5">
      <legend className="sr-only">{label}</legend>
      <div className="flex items-center justify-between gap-2 text-xs">
        <label htmlFor={filterId} className="font-semibold text-[var(--brand-text)]">{label}</label>
        <span className="text-[var(--brand-muted)]">{selected.length} selected</span>
      </div>
      <input
        id={filterId}
        type="search"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder={placeholder}
        className="w-full min-h-[38px] px-2.5 py-1.5 text-xs bg-[var(--brand-bg)] border border-[var(--brand-border)] rounded-lg text-[var(--brand-text)] placeholder:text-[var(--brand-muted)] focus:outline-none focus:border-[var(--brand-primary)]"
      />
      <div className="max-h-28 overflow-y-auto divide-y divide-[var(--brand-border-subtle)] text-xs">
        {visible.length === 0 ? (
          <p className="py-2 text-[var(--brand-muted)]">No matches</p>
        ) : (
          visible.map((opt) => (
            <label key={opt.value} className="flex items-center gap-2 min-h-[36px] py-1 cursor-pointer hover:bg-[var(--brand-surface-subtle)] px-1 rounded">
              <input
                type="checkbox"
                checked={selected.includes(opt.value)}
                onChange={() => toggle(opt.value)}
                className="w-4 h-4 accent-[var(--brand-primary)] shrink-0"
              />
              <span className="text-[var(--brand-text)] truncate">{opt.label}</span>
              {opt.hint && <span className="text-[var(--brand-muted)] text-[11px] ml-auto shrink-0">{opt.hint}</span>}
            </label>
          ))
        )}
      </div>
    </fieldset>
  );
}
