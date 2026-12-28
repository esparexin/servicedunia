'use client';

import { useState } from 'react';

export interface AssociationOption {
  value: string;
  label: string;
  hint?: string;
}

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
  const needle = filter.trim().toLowerCase();
  const visible = needle
    ? options.filter((o) => o.label.toLowerCase().includes(needle) || (o.hint && o.hint.toLowerCase().includes(needle)))
    : options;

  const toggle = (val: string) =>
    onChange(selected.includes(val) ? selected.filter((item) => item !== val) : [...selected, val]);

  return (
    <div className="space-y-1.5 bg-white border border-slate-200 rounded-lg p-2.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-slate-700">{label}</span>
        <span className="text-slate-500">{selected.length} selected</span>
      </div>
      <input
        type="search"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded focus:outline-none focus:border-blue-500"
      />
      <div className="max-h-28 overflow-y-auto divide-y divide-slate-100 text-xs">
        {visible.length === 0 ? (
          <p className="py-2 text-slate-400">No matches</p>
        ) : (
          visible.map((opt) => (
            <label key={opt.value} className="flex items-center gap-2 py-1 cursor-pointer hover:bg-slate-50 px-1">
              <input type="checkbox" checked={selected.includes(opt.value)} onChange={() => toggle(opt.value)} />
              <span className="text-slate-800 truncate">{opt.label}</span>
              {opt.hint && <span className="text-slate-400 text-[11px] ml-auto shrink-0">{opt.hint}</span>}
            </label>
          ))
        )}
      </div>
    </div>
  );
}
