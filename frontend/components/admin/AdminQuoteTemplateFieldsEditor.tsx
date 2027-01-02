'use client';

import {
  TEMPLATE_FIELD_SECTIONS,
  type MasterAttributeDto,
  type MasterAttributeOption,
  type MasterConditionalRule,
  type MasterUnitDto,
  type TemplateFieldSection,
} from '@servicedunia/contracts';
import { Button } from '@/components/ui/Button';
import { FormInput, FormSelect } from '@/components/ui/FormField';
import { PlusIcon, TrashIcon } from '@/components/ui/Icons';
import { AdminQuoteTemplateFieldOverrides } from './AdminQuoteTemplateFieldOverrides';

export interface TemplateFieldDraft {
  attributeId: string;
  section: TemplateFieldSection;
  isRequired: boolean;
  isVariantOption: boolean;
  labelOverride: string;
  sortOrder: number;
  defaultValueText: string;
  unitIdOverride: string | null;
  optionsOverrideText: string;
  existingOptionsOverride: MasterAttributeOption[] | null;
  conditionalRuleOverride: MasterConditionalRule | null;
}

interface AdminQuoteTemplateFieldsEditorProps {
  fields: TemplateFieldDraft[];
  attributes: MasterAttributeDto[];
  units: MasterUnitDto[];
  addAttrId: string;
  onAddAttrIdChange: (id: string) => void;
  onAddField: () => void;
  onUpdateField: (index: number, patch: Partial<TemplateFieldDraft>) => void;
  onRemoveField: (index: number) => void;
}

export function AdminQuoteTemplateFieldsEditor({
  fields, attributes, units, addAttrId, onAddAttrIdChange, onAddField, onUpdateField, onRemoveField,
}: AdminQuoteTemplateFieldsEditorProps) {
  const usedIds = new Set(fields.map((f) => f.attributeId));
  const availableAttrs = attributes.filter((a) => !usedIds.has(a.id));
  const attrMap = new Map(attributes.map((a) => [a.id, a]));

  return (
    <section className="bg-white border border-[var(--brand-border)] rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-sm font-bold text-[var(--brand-text)]">Template Fields ({fields.length})</h2>
        <div className="flex flex-wrap items-end gap-2">
          <FormSelect label="Add Attribute" value={addAttrId} onChange={(e) => onAddAttrIdChange(e.target.value)}>
            <option value="">Select attribute...</option>
            {availableAttrs.map((a) => <option key={a.id} value={a.id}>{a.name} ({a.valueType})</option>)}
          </FormSelect>
          <Button type="button" size="sm" variant="accent" icon={<PlusIcon />} disabled={!addAttrId} onClick={onAddField}>Add Field</Button>
        </div>
      </div>

      {fields.length === 0 ? (
        <p className="text-xs text-[var(--brand-muted)]">No attributes mapped yet. Add attributes above to define product specification fields.</p>
      ) : (
        <ul className="divide-y divide-[var(--brand-border)] border border-[var(--brand-border)] rounded-lg">
          {fields.map((field, idx) => {
            const attr = attrMap.get(field.attributeId);
            return (
              <li key={field.attributeId} className="p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-[var(--brand-text)]">{attr?.name || field.attributeId}</span>
                    {attr && <span className="ml-2 text-[var(--brand-muted)]">/{attr.slug} · {attr.valueType}</span>}
                  </div>
                  <Button type="button" size="sm" variant="danger" iconOnly icon={<TrashIcon />} aria-label={`Remove ${attr?.name || 'field'}`} onClick={() => onRemoveField(idx)} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-end">
                  <FormSelect label="Section" value={field.section} onChange={(e) => onUpdateField(idx, { section: e.target.value as TemplateFieldSection })}>
                    {TEMPLATE_FIELD_SECTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </FormSelect>
                  <FormInput label="Label Override" value={field.labelOverride} onChange={(e) => onUpdateField(idx, { labelOverride: e.target.value })} placeholder="Default label" />
                  <FormInput label="Sort Order" type="number" min={0} value={String(field.sortOrder)} onChange={(e) => onUpdateField(idx, { sortOrder: Math.max(0, Number(e.target.value) || 0) })} />
                  <div className="flex items-center gap-3 pb-1.5">
                    <label className="sd-compact inline-flex items-center gap-1.5"><input type="checkbox" checked={field.isRequired} onChange={(e) => onUpdateField(idx, { isRequired: e.target.checked })} /> Required</label>
                    <label className="sd-compact inline-flex items-center gap-1.5"><input type="checkbox" checked={field.isVariantOption} onChange={(e) => onUpdateField(idx, { isVariantOption: e.target.checked })} /> Variant</label>
                  </div>
                </div>
                <AdminQuoteTemplateFieldOverrides
                  attr={attr} attributes={attributes} units={units}
                  defaultValueText={field.defaultValueText} unitIdOverride={field.unitIdOverride}
                  optionsOverrideText={field.optionsOverrideText} conditionalRuleOverride={field.conditionalRuleOverride}
                  onChange={(patch) => onUpdateField(idx, patch)}
                />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
