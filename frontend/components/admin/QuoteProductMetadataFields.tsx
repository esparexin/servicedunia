'use client';

import type { MasterModelDto, MasterUnitDto } from '@servicedunia/contracts';
import type { QuoteProductEditorValues } from '@/lib/quote-admin-api';
import { FormInput, FormSelect, FormTextarea } from '@/components/ui/FormField';
import { VerificationSourcesField } from '@/components/ui/VerificationSourcesField';

interface QuoteProductMetadataFieldsProps {
  values: QuoteProductEditorValues;
  units: MasterUnitDto[];
  models: MasterModelDto[];
  onPatch: (patch: Partial<QuoteProductEditorValues>) => void;
}

/** Optional master model/unit links, identifiers (barcode/GTIN), and structured key features. */
export function QuoteProductMetadataFields({
  values,
  units,
  models,
  onPatch,
}: QuoteProductMetadataFieldsProps) {
  return (
    <div className="space-y-3 border-t border-[var(--brand-border-subtle)] pt-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <FormSelect
          label="Master Model"
          value={values.modelId}
          onChange={(e) => {
            const nextId = e.target.value;
            const matched = models.find((m) => m.id === nextId);
            onPatch({
              modelId: nextId,
              ...(!values.model && matched?.modelNumber ? { model: matched.modelNumber } : {}),
            });
          }}
        >
          <option value="">None</option>
          {models.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}{m.modelNumber ? ` (${m.modelNumber})` : ''}
            </option>
          ))}
        </FormSelect>
        <FormSelect
          label="Master Unit"
          value={values.unitId}
          onChange={(e) => {
            const nextId = e.target.value;
            const matched = units.find((u) => u.id === nextId);
            onPatch({ unitId: nextId, ...(matched ? { unit: matched.symbol || matched.name } : {}) });
          }}
        >
          <option value="">Custom unit ({values.unit})</option>
          {units.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name} ({u.symbol})
            </option>
          ))}
        </FormSelect>
        <FormInput
          label="Barcode"
          value={values.barcode}
          onChange={(e) => onPatch({ barcode: e.target.value })}
          placeholder="Optional EAN/UPC"
        />
        <FormInput
          label="GTIN"
          value={values.gtin}
          onChange={(e) => onPatch({ gtin: e.target.value })}
          placeholder="8–14 digit GTIN"
        />
      </div>

      <FormTextarea
        label="Key Features (one per line, separate from Specifications)"
        rows={3}
        value={values.featuresText}
        onChange={(e) => onPatch({ featuresText: e.target.value })}
        placeholder="24x7 Color Night Vision&#10;Built-in Two-Way Audio Mic & Speaker&#10;IP67 Weatherproof Housing"
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <FormInput
          label="Last Verified Date"
          type="date"
          value={values.lastVerifiedAt}
          onChange={(e) => onPatch({ lastVerifiedAt: e.target.value })}
        />
        <div className="sm:col-span-2">
          <VerificationSourcesField
            label="Admin Verification Sources (Label | https://url per line)"
            placeholder="Manufacturer Datasheet | https://www.cpplusworld.com/...&#10;Distributor Page | https://..."
            value={values.verificationSourcesText}
            onChange={(verificationSourcesText) => onPatch({ verificationSourcesText })}
          />
        </div>
      </div>

      {models.length > 0 && (
        <fieldset className="rounded-lg border border-[var(--brand-border)] p-2.5 space-y-1.5">
          <legend className="px-1 text-xs font-semibold text-[var(--brand-text)]">Compatible Master Models</legend>
          <div className="flex flex-wrap gap-2">
            {models.map((m) => {
              const checked = values.compatibleModelIds.includes(m.id);
              return (
                <label
                  key={m.id}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-[var(--brand-border)] px-2 py-1 text-xs cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => {
                      const next = e.target.checked
                        ? [...values.compatibleModelIds, m.id]
                        : values.compatibleModelIds.filter((id) => id !== m.id);
                      onPatch({ compatibleModelIds: Array.from(new Set(next)) });
                    }}
                    className="h-3.5 w-3.5 rounded border-[var(--brand-border-strong)]"
                  />
                  <span>{m.name}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}
    </div>
  );
}
