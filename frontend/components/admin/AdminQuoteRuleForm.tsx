'use client';

import { useState, type FormEvent } from 'react';
import {
  QUOTE_RULE_QUANTITY_MODES, QUOTE_RULE_REQUIREMENTS, QUOTE_RULE_TYPES, quoteSlugify,
  type MasterAttributeDto, type QuoteCategoryResponse, type QuoteCompatibilityRuleCreate,
  type QuoteCompatibilityRuleDto, type QuoteRuleCondition,
} from '@servicedunia/contracts';
import { buildHierarchicalCategoryOptions } from '@/lib/quote-category-tree';
import { Button } from '@/components/ui/Button';
import { FormInput, FormSelect, FormTextarea } from '@/components/ui/FormField';
import { QuoteRuleConditionsEditor } from './QuoteRuleConditionsEditor';

interface AdminQuoteRuleFormProps {
  editing: QuoteCompatibilityRuleDto | null;
  categories: QuoteCategoryResponse[];
  attributes: MasterAttributeDto[];
  busy: boolean;
  onSave: (payload: QuoteCompatibilityRuleCreate) => Promise<void>;
  onCancel: () => void;
}

export function AdminQuoteRuleForm({ editing, categories, attributes, busy, onSave, onCancel }: AdminQuoteRuleFormProps) {
  const [name, setName] = useState(editing?.name || '');
  const [slug, setSlug] = useState(editing?.slug || '');
  const [ruleType, setRuleType] = useState<QuoteCompatibilityRuleDto['ruleType']>(editing?.ruleType || 'recommend_accessory');
  const [requirement, setRequirement] = useState<QuoteCompatibilityRuleDto['requirement']>(editing?.requirement || 'optional');
  const [sourceCatSlugs, setSourceCatSlugs] = useState<string[]>(editing?.sourceCategorySlugs || []);
  const [targetCatSlug, setTargetCatSlug] = useState(editing?.targetCategorySlug || categories[0]?.slug || '');
  const [sourceConditions, setSourceConditions] = useState<QuoteRuleCondition[]>(editing?.sourceConditions || []);
  const [exclusionConditions, setExclusionConditions] = useState<QuoteRuleCondition[]>(editing?.exclusionConditions || []);
  const [capacityAttrSlug, setCapacityAttrSlug] = useState(editing?.capacityAttributeSlug || '');
  const [compareAttrSlug, setCompareAttrSlug] = useState(editing?.compareAttributeSlug || '');
  const [compareTargetAttrSlug, setCompareTargetAttrSlug] = useState(editing?.compareTargetAttributeSlug || '');
  const [compareOperator, setCompareOperator] = useState<'lte' | 'gte' | 'eq'>(editing?.compareOperator || 'lte');
  const [quantityMode, setQuantityMode] = useState<QuoteCompatibilityRuleDto['quantityMode']>(editing?.quantityMode || 'per_source_unit');
  const [quantityRatio, setQuantityRatio] = useState(String(editing?.quantityRatio ?? 1));
  const [priority, setPriority] = useState(String(editing?.priority ?? 100));
  const [customerTitle, setCustomerTitle] = useState(editing?.customerTitle || '');
  const [customerMessage, setCustomerMessage] = useState(editing?.customerMessage || '');

  const catOpts = buildHierarchicalCategoryOptions(categories).map((o) => ({
    ...o,
    slug: categories.find((c) => c.id === o.id)?.slug || '',
  }));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !targetCatSlug || !customerTitle.trim() || !customerMessage.trim()) return;
    await onSave({
      name: name.trim(),
      slug: slug.trim() || quoteSlugify(name),
      ruleType,
      requirement,
      sourceCategorySlugs: sourceCatSlugs,
      targetCategorySlug: targetCatSlug,
      sourceConditions: sourceConditions.filter((c) => c.attributeSlug),
      exclusionConditions: exclusionConditions.filter((c) => c.attributeSlug),
      targetConditions: [],
      ...(ruleType === 'capacity_check' && capacityAttrSlug ? { capacityAttributeSlug: capacityAttrSlug } : {}),
      ...(ruleType === 'compatibility_check' && compareAttrSlug && compareTargetAttrSlug
        ? { compareAttributeSlug: compareAttrSlug, compareTargetAttributeSlug: compareTargetAttrSlug, compareOperator }
        : {}),
      quantityMode,
      quantityRatio: Math.max(0, Number(quantityRatio || '1')),
      quantityMin: 1,
      priority: Math.max(0, Math.round(Number(priority || '100'))),
      customerTitle: customerTitle.trim(),
      customerMessage: customerMessage.trim(),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-[var(--brand-border)] rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between"><h3 className="text-sm font-bold">{editing ? `Edit Rule: ${editing.name}` : 'Create Smart Quote Rule'}</h3><Button type="button" size="sm" variant="ghost" onClick={onCancel}>Cancel</Button></div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <FormInput label="Rule Name" required value={name} onChange={(e) => { setName(e.target.value); if (!editing) setSlug(quoteSlugify(e.target.value)); }} />
        <FormInput label="Slug" required value={slug} disabled={Boolean(editing && editing.status !== 'DRAFT')} onChange={(e) => setSlug(e.target.value)} />
        <FormSelect label="Rule Type" value={ruleType} onChange={(e) => setRuleType(e.target.value as QuoteCompatibilityRuleDto['ruleType'])}>
          {QUOTE_RULE_TYPES.map((t) => <option key={t} value={t}>{t.replaceAll('_', ' ')}</option>)}
        </FormSelect>
        <FormSelect label="Requirement Level" value={requirement} onChange={(e) => setRequirement(e.target.value as QuoteCompatibilityRuleDto['requirement'])}>
          {QUOTE_RULE_REQUIREMENTS.map((r) => <option key={r} value={r}>{r}</option>)}
        </FormSelect>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
        <FormSelect label="Target / Recommended Category" required value={targetCatSlug} onChange={(e) => setTargetCatSlug(e.target.value)}>
          {catOpts.map((c) => <option key={c.id} value={c.slug}>{c.label}</option>)}
        </FormSelect>
        <FormSelect label="Qty Mode" value={quantityMode} onChange={(e) => setQuantityMode(e.target.value as QuoteCompatibilityRuleDto['quantityMode'])}>
          {QUOTE_RULE_QUANTITY_MODES.map((m) => <option key={m} value={m}>{m.replaceAll('_', ' ')}</option>)}
        </FormSelect>
        <FormInput label="Qty Ratio per Source" type="number" step="0.5" min="0" value={quantityRatio} onChange={(e) => setQuantityRatio(e.target.value)} />
        <FormInput label="Priority (0-1000)" type="number" min="0" max="1000" value={priority} onChange={(e) => setPriority(e.target.value)} />
      </div>
      {ruleType === 'capacity_check' && (
        <FormSelect label="Capacity Source Attribute" value={capacityAttrSlug} onChange={(e) => setCapacityAttrSlug(e.target.value)}>
          <option value="">Select numeric/channel attribute</option>
          {attributes.map((a) => <option key={a.id} value={a.slug}>{a.name} ({a.slug})</option>)}
        </FormSelect>
      )}
      {ruleType === 'compatibility_check' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <FormSelect label="Source Attribute" value={compareAttrSlug} onChange={(e) => setCompareAttrSlug(e.target.value)}>
            <option value="">None</option>
            {attributes.map((a) => <option key={a.id} value={a.slug}>{a.name}</option>)}
          </FormSelect>
          <FormSelect label="Constraint Operator" value={compareOperator} onChange={(e) => setCompareOperator(e.target.value as 'lte' | 'gte' | 'eq')}>
            <option value="lte">Source &lt;= Target</option><option value="gte">Source &gt;= Target</option><option value="eq">Equal</option>
          </FormSelect>
          <FormSelect label="Target Attribute" value={compareTargetAttrSlug} onChange={(e) => setCompareTargetAttrSlug(e.target.value)}>
            <option value="">None</option>
            {attributes.map((a) => <option key={a.id} value={a.slug}>{a.name}</option>)}
          </FormSelect>
        </div>
      )}
      <fieldset className="rounded-lg border border-[var(--brand-border)] p-2.5 space-y-1.5">
        <legend className="px-1 text-xs font-semibold">Trigger Categories (blank = attribute match only)</legend>
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <label key={cat.id} className="inline-flex items-center gap-1.5 rounded border border-[var(--brand-border)] px-2 py-1 text-xs cursor-pointer">
              <input type="checkbox" checked={sourceCatSlugs.includes(cat.slug)} onChange={(e) => setSourceCatSlugs((prev) => e.target.checked ? [...prev, cat.slug] : prev.filter((s) => s !== cat.slug))} />
              <span>{cat.name}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <QuoteRuleConditionsEditor title="Source Product Attribute Conditions" conditions={sourceConditions} attributes={attributes} onChange={setSourceConditions} />
      <QuoteRuleConditionsEditor title="Exclusion Conditions (e.g. skip wireless/solar)" conditions={exclusionConditions} attributes={attributes} onChange={setExclusionConditions} />
      <FormInput label="Customer Guidance Title" required value={customerTitle} onChange={(e) => setCustomerTitle(e.target.value)} placeholder="e.g. 12V CCTV SMPS Power Supply" />
      <FormTextarea label="Customer Guidance Message (supports {qty}, {sourceQty}, {capacity}, {targetQty})" required rows={2} value={customerMessage} onChange={(e) => setCustomerMessage(e.target.value)} />
      <div className="flex justify-end"><Button type="submit" size="sm" variant="primary" loading={busy}>{editing ? 'Save Rule' : 'Create Draft Rule'}</Button></div>
    </form>
  );
}
