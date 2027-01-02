'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { FormInput, FormTextarea } from '@/components/ui/FormField';
import { PlusIcon } from '@/components/ui/Icons';

interface QuoteUnlistedSectionProps {
  defaultOpen?: boolean;
  onAdd: (entry: {
    productName: string;
    variantModel?: string | null;
    unit: string;
    requestedSpecs?: string | null;
    quantity: number;
  }) => void;
}

export function QuoteUnlistedSection({ defaultOpen = false, onAdd }: QuoteUnlistedSectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  const [productName, setProductName] = useState('');
  const [variantModel, setVariantModel] = useState('');
  const [unit, setUnit] = useState('piece');
  const [quantity, setQuantity] = useState(1);
  const [requestedSpecs, setRequestedSpecs] = useState('');
  const [error, setError] = useState('');

  const handleAdd = () => {
    if (!productName.trim()) {
      setError('Enter the product or accessory name.');
      return;
    }
    onAdd({
      productName: productName.trim(),
      variantModel: variantModel.trim() || null,
      unit: unit.trim() || 'piece',
      requestedSpecs: requestedSpecs.trim() || null,
      quantity,
    });
    setProductName('');
    setVariantModel('');
    setUnit('piece');
    setQuantity(1);
    setRequestedSpecs('');
    setError('');
    setOpen(false);
  };

  return (
    <section id="unlisted" className="rounded-xl border border-[var(--brand-border)] bg-white px-3 py-2 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-xs font-medium text-[var(--brand-muted)]">Need an unlisted item?</span>
        <Button type="button" size="sm" variant="ghost" icon={open ? undefined : <PlusIcon />} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          {open ? 'Hide' : 'Add'}
        </Button>
      </div>
      {open && (
        <div className="space-y-3 pt-2 border-t border-[var(--brand-border-subtle)]">
          <FormInput name="productName" label="Item Description / Name" required value={productName} error={error} onChange={(e) => { setProductName(e.target.value); if (error) setError(''); }} placeholder="e.g. 12U Floor Standing Server Rack" />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <FormInput name="variantModel" label="Model / Brand" value={variantModel} onChange={(e) => setVariantModel(e.target.value)} placeholder="Optional" />
            <FormInput name="unit" label="Unit" value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="piece / meter / box" />
            <FormInput name="quantity" label="Required Quantity" type="number" min={1} max={999} value={quantity} onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))} />
          </div>
          <FormTextarea name="requestedSpecs" label="Technical Requirements" rows={2} value={requestedSpecs} onChange={(e) => setRequestedSpecs(e.target.value)} placeholder="Capacity, cable type, warranty expectation, or site requirements" />
          <div className="flex justify-end">
            <Button type="button" size="sm" variant="secondary" icon={<PlusIcon />} onClick={handleAdd}>Add to Quote Cart</Button>
          </div>
        </div>
      )}
    </section>
  );
}
