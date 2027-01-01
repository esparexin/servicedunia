'use client';

import type { FaqItemDto } from '@servicedunia/contracts';
import { Button } from './Button';
import { FormInput, FormTextarea } from './FormField';

export function FaqItemsEditor({
  items,
  onChange,
}: {
  items: FaqItemDto[];
  onChange: (next: FaqItemDto[]) => void;
}) {
  const updateItem = (idx: number, field: 'question' | 'answer', value: string) => {
    onChange(items.map((item, i) => (i === idx ? { ...item, [field]: value } : item)));
  };

  return (
    <div className="bg-[var(--brand-surface-subtle)] p-4 rounded-xl border border-[var(--brand-border)] space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold text-[var(--brand-primary)] uppercase tracking-wider">FAQ Items (AEO / Structured Data)</p>
        <Button size="sm" variant="secondary" onClick={() => onChange([...items, { question: '', answer: '' }])}>
          + Add FAQ
        </Button>
      </div>
      {items.length === 0 && <p className="text-xs text-slate-500">No FAQ entries added yet.</p>}
      {items.map((item, idx) => (
        <div key={idx} className="bg-white border border-slate-200 rounded-xl p-3 space-y-2">
          <FormInput label={`Question ${idx + 1}`} required value={item.question} onChange={(e) => updateItem(idx, 'question', e.target.value)} />
          <FormTextarea label={`Answer ${idx + 1}`} required rows={2} value={item.answer} onChange={(e) => updateItem(idx, 'answer', e.target.value)} />
          <Button size="sm" variant="danger" onClick={() => onChange(items.filter((_, i) => i !== idx))}>
            Remove FAQ
          </Button>
        </div>
      ))}
    </div>
  );
}
