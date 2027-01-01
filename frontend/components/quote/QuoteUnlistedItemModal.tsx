'use client';

import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { FormInput, FormTextarea } from '@/components/ui/FormField';
import { ModalDialog } from '@/components/ui/ModalDialog';

interface QuoteUnlistedItemModalProps {
  open: boolean;
  onClose: () => void;
  onAdd: (entry: {
    productName: string;
    variantModel?: string | null;
    unit: string;
    requestedSpecs?: string | null;
    quantity: number;
  }) => void;
}

export function QuoteUnlistedItemModal({ open, onClose, onAdd }: QuoteUnlistedItemModalProps) {
  const [productName, setProductName] = useState('');
  const [variantModel, setVariantModel] = useState('');
  const [unit, setUnit] = useState('piece');
  const [quantity, setQuantity] = useState(1);
  const [requestedSpecs, setRequestedSpecs] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!productName.trim()) {
      setError('Enter the product or accessory name.');
      return;
    }
    onAdd({
      productName,
      variantModel: variantModel || null,
      unit: unit || 'piece',
      requestedSpecs: requestedSpecs || null,
      quantity,
    });
    setProductName('');
    setVariantModel('');
    setUnit('piece');
    setQuantity(1);
    setRequestedSpecs('');
    setError('');
    onClose();
  };

  return (
    <ModalDialog open={open} onClose={onClose} title="Request Custom / Unlisted Item" maxWidthClass="max-w-lg">
      <form onSubmit={handleSubmit} className="space-y-3">
        <p className="text-xs text-[var(--brand-muted)]">
          Need a part, cable length, or model not listed above? Add it here for pricing confirmation.
        </p>
        <FormInput
          label="Item Description / Name"
          required
          value={productName}
          error={error}
          onChange={(e) => {
            setProductName(e.target.value);
            if (error) setError('');
          }}
          placeholder="e.g. 12U Floor Standing Server Rack"
        />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <FormInput
            label="Model / Brand"
            value={variantModel}
            onChange={(e) => setVariantModel(e.target.value)}
            placeholder="Optional"
          />
          <FormInput
            label="Unit"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            placeholder="piece / meter / box"
          />
          <FormInput
            label="Quantity"
            type="number"
            min={1}
            max={999}
            value={quantity}
            onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
          />
        </div>
        <FormTextarea
          label="Technical Requirements"
          rows={3}
          value={requestedSpecs}
          onChange={(e) => setRequestedSpecs(e.target.value)}
          placeholder="Capacity, cable type, warranty expectation, or site requirements"
        />
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" size="sm" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" size="sm" variant="primary">
            Add to Quote Basket
          </Button>
        </div>
      </form>
    </ModalDialog>
  );
}
