'use client';

import { useState, type FormEvent } from 'react';
import {
  MASTER_ATTRIBUTE_VALUE_TYPES, quoteSlugify,
  type MasterAttributeDto, type MasterModelDto, type MasterUnitDto,
} from '@servicedunia/contracts';
import { updateMasterAttribute, updateMasterModel, updateMasterUnit, type MasterTabKind } from '@/lib/quote-master-api';
import {
  buildConditionalRulePayload,
  formatAttributeOptionsText,
  formatConditionalRuleValue,
  parseAttributeOptionsInput,
} from '@/lib/quote-master-options';
import { Button } from '@/components/ui/Button';
import { FormInput, FormSelect } from '@/components/ui/FormField';
import { CloseIcon } from '@/components/ui/Icons';
import { QuoteAttributeRuleFields, type RuleAndConstraintsDraft } from './QuoteAttributeRuleFields';

interface RowEditorProps {
  kind: MasterTabKind;
  id: string;
  token: string;
  units: MasterUnitDto[];
  attributes: MasterAttributeDto[];
  models: MasterModelDto[];
  onSaved: () => void;
  onCancel: () => void;
  onError: (m: string) => void;
}

const optNum = (raw?: string): number | null => {
  const s = (raw || '').trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
};

export function AdminQuoteMasterRowEditor({ kind, id, token, units, attributes, models, onSaved, onCancel, onError }: RowEditorProps) {
  const unitItem = kind === 'units' ? units.find((u) => u.id === id) : undefined;
  const modelItem = kind === 'models' ? models.find((m) => m.id === id) : undefined;
  const attrItem = kind === 'attributes' ? attributes.find((a) => a.id === id) : undefined;
  const item = unitItem || modelItem || attrItem;
  const [name, setName] = useState(item?.name || '');
  const [slug, setSlug] = useState(item?.slug || '');
  const [extra, setExtra] = useState(unitItem?.symbol ?? modelItem?.modelNumber ?? attrItem?.displayGroup ?? '');
  const [valueType, setValueType] = useState<MasterAttributeDto['valueType']>(attrItem?.valueType || 'text');
  const [unitId, setUnitId] = useState(attrItem?.unitId || '');
  const [allowMultiple, setAllowMultiple] = useState(Boolean(attrItem?.allowMultiple));
  const [isFilterable, setIsFilterable] = useState(attrItem ? attrItem.isFilterable !== false : true);
  const [isSearchable, setIsSearchable] = useState(attrItem ? attrItem.isSearchable !== false : true);
  const [isDisplayable, setIsDisplayable] = useState(attrItem ? attrItem.isDisplayable !== false : true);
  const [optionsText, setOptionsText] = useState(attrItem ? formatAttributeOptionsText(attrItem.options) : '');
  const [constraints, setConstraints] = useState<RuleAndConstraintsDraft>(() => ({
    dependsOnSlug: attrItem?.conditionalRule?.dependsOnAttributeSlug || '',
    operator: attrItem?.conditionalRule?.operator || 'eq',
    ruleValue: formatConditionalRuleValue(attrItem?.conditionalRule),
    minValue: attrItem?.minValue != null ? String(attrItem.minValue) : '',
    maxValue: attrItem?.maxValue != null ? String(attrItem.maxValue) : '',
    stepValue: attrItem?.stepValue != null ? String(attrItem.stepValue) : '',
    validationRegex: attrItem?.validationRegex || '',
  }));
  const [busy, setBusy] = useState(false);
  if (!item) return null;

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true); onError('');
    try {
      const nextSlug = slug.trim() || quoteSlugify(name);
      if (kind === 'units') await updateMasterUnit(token, id, { name: name.trim(), symbol: extra.trim() || name.trim().slice(0, 6), slug: nextSlug });
      else if (kind === 'models') await updateMasterModel(token, id, { name: name.trim(), slug: nextSlug, modelNumber: extra.trim() || null });
      else if (attrItem) await updateMasterAttribute(token, id, {
        name: name.trim(), slug: nextSlug, valueType, unitId: unitId || null, allowMultiple,
        displayGroup: extra.trim() || null, isFilterable, isSearchable, isDisplayable,
        minValue: valueType === 'number' ? optNum(constraints.minValue) : null,
        maxValue: valueType === 'number' ? optNum(constraints.maxValue) : null,
        stepValue: valueType === 'number' ? optNum(constraints.stepValue) : null,
        validationRegex: valueType === 'text' ? (constraints.validationRegex?.trim() || null) : null,
        conditionalRule: buildConditionalRulePayload({
          dependsOnAttributeSlug: constraints.dependsOnSlug, operator: constraints.operator, valueText: constraints.ruleValue,
        }),
        options: valueType === 'select' || valueType === 'multi_select' ? parseAttributeOptionsInput(optionsText, attrItem.options) : attrItem.options,
      });
      onSaved();
    } catch (err: unknown) { onError(err instanceof Error ? err.message : 'Update failed.'); }
    finally { setBusy(false); }
  };

  return (
    <form onSubmit={handleSave} className="w-full space-y-2.5 bg-[var(--brand-surface-subtle)] p-3 rounded-lg border border-[var(--brand-border)]">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <FormInput label="Name" required value={name} onChange={(e) => setName(e.target.value)} />
        <FormInput label="Slug" required value={slug} onChange={(e) => setSlug(e.target.value)} />
        {kind === 'attributes' ? (
          <FormSelect label="Value Type" value={valueType} onChange={(e) => setValueType(e.target.value as MasterAttributeDto['valueType'])}>
            {MASTER_ATTRIBUTE_VALUE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </FormSelect>
        ) : (
          <FormInput label={kind === 'units' ? 'Symbol' : 'Model Number'} value={extra} onChange={(e) => setExtra(e.target.value)} />
        )}
      </div>

      {kind === 'attributes' && (
        <div className="space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <FormSelect label="Unit (Optional)" value={unitId} onChange={(e) => setUnitId(e.target.value)}>
              <option value="">None</option>
              {units.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.symbol})</option>)}
            </FormSelect>
            <FormInput label="Display Group" value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="e.g. Video & Lens" />
          </div>
          {(valueType === 'select' || valueType === 'multi_select') && (
            <FormInput label="Options (comma-separated, optional value | label)" value={optionsText} onChange={(e) => setOptionsText(e.target.value)} placeholder="2mp | 2MP, 4mp | 4MP" />
          )}
          <div className="flex flex-wrap gap-4 text-xs text-[var(--brand-text)]">
            <label className="sd-compact inline-flex items-center gap-1.5"><input type="checkbox" checked={allowMultiple} onChange={(e) => setAllowMultiple(e.target.checked)} /> Allow Multiple</label>
            <label className="sd-compact inline-flex items-center gap-1.5"><input type="checkbox" checked={isFilterable} onChange={(e) => setIsFilterable(e.target.checked)} /> Filterable</label>
            <label className="sd-compact inline-flex items-center gap-1.5"><input type="checkbox" checked={isSearchable} onChange={(e) => setIsSearchable(e.target.checked)} /> Searchable</label>
            <label className="sd-compact inline-flex items-center gap-1.5"><input type="checkbox" checked={isDisplayable} onChange={(e) => setIsDisplayable(e.target.checked)} /> Displayable</label>
          </div>
          <QuoteAttributeRuleFields draft={constraints} attributes={attributes} excludeSlug={attrItem?.slug} valueType={valueType} showConstraints onChange={(p) => setConstraints((prev) => ({ ...prev, ...p }))} />
        </div>
      )}

      <div className="flex items-center justify-end gap-1.5">
        <Button type="button" size="sm" variant="ghost" iconOnly icon={<CloseIcon />} aria-label="Cancel edit" onClick={onCancel} disabled={busy} />
        <Button type="submit" size="sm" variant="primary" loading={busy}>Save Changes</Button>
      </div>
    </form>
  );
}
