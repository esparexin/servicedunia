'use client';

import { useMemo, useState } from 'react';
import {
  TEMPLATE_FIELD_SECTIONS,
  type MasterAttributeDto,
  type TemplateFieldSection,
} from '@servicedunia/contracts';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';

export interface CategoryAttrDraft {
  attributeId: string;
  isRequired: boolean;
  section: TemplateFieldSection;
}

/** Searchable, grouped master-attribute selector replacing flat 83-checkbox lists. */
export function AdminCategoryAttributePicker({
  attributes,
  selected,
  onChange,
}: {
  attributes: MasterAttributeDto[];
  selected: CategoryAttrDraft[];
  onChange: (next: CategoryAttrDraft[]) => void;
}) {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query);
  const selectedMap = useMemo(() => new Map(selected.map((s) => [s.attributeId, s])), [selected]);

  const groups = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    const map = new Map<string, MasterAttributeDto[]>();
    for (const attr of attributes) {
      if (q && !`${attr.name} ${attr.slug} ${attr.displayGroup || ''}`.toLowerCase().includes(q)) continue;
      const grp = attr.displayGroup || 'General Specifications';
      map.set(grp, [...(map.get(grp) ?? []), attr]);
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [attributes, debouncedQuery]);

  const toggle = (attrId: string, checked: boolean) => {
    onChange(
      checked
        ? [...selected, { attributeId: attrId, isRequired: false, section: 'essential' }]
        : selected.filter((s) => s.attributeId !== attrId),
    );
  };

  const patch = (attrId: string, upd: Partial<CategoryAttrDraft>) =>
    onChange(selected.map((s) => (s.attributeId === attrId ? { ...s, ...upd } : s)));

  return (
    <fieldset className="rounded-lg border border-[var(--brand-border)] p-3 space-y-2.5">
      <legend className="px-1 text-xs font-semibold text-[var(--brand-text)]">
        Category Specification Overrides ({selected.length} assigned)
      </legend>
      <search>
        <input
          type="search"
          aria-label="Filter master attributes"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search attributes by name, slug, or group..."
          className="w-full min-h-[38px] rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3 text-xs text-[var(--brand-text)] focus:border-[var(--brand-primary)] focus:outline-none"
        />
      </search>
      {groups.length === 0 ? (
        <p className="text-xs text-[var(--brand-muted)]">No matching attributes.</p>
      ) : (
        <div className="space-y-2">
          {groups.map(([groupName, items]) => {
            const countInGroup = items.filter((a) => selectedMap.has(a.id)).length;
            return (
              <details
                key={groupName}
                open={Boolean(debouncedQuery.trim()) || countInGroup > 0}
                className="rounded-lg border border-[var(--brand-border-subtle)] bg-[var(--brand-surface-subtle)] px-2.5 py-1.5"
              >
                <summary className="cursor-pointer select-none text-xs font-semibold text-[var(--brand-text)]">
                  {groupName} ({countInGroup}/{items.length})
                </summary>
                <ul className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5 pb-1">
                  {items.map((attr) => {
                    const entry = selectedMap.get(attr.id);
                    return (
                      <li key={attr.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--brand-border)] bg-white px-2.5 py-1.5 text-xs">
                        <label className="sd-compact inline-flex items-center gap-1.5 cursor-pointer min-w-0">
                          <input type="checkbox" checked={Boolean(entry)} onChange={(e) => toggle(attr.id, e.target.checked)} />
                          <span className="truncate font-medium text-[var(--brand-text)]">{attr.name}</span>
                        </label>
                        {entry && (
                          <div className="flex items-center gap-2 shrink-0">
                            <select
                              aria-label={`Section for ${attr.name}`}
                              value={entry.section}
                              onChange={(e) => patch(attr.id, { section: e.target.value as TemplateFieldSection })}
                              className="sd-compact rounded border border-[var(--brand-border)] px-1.5 py-0.5 text-[11px]"
                            >
                              {TEMPLATE_FIELD_SECTIONS.map((sec) => <option key={sec} value={sec}>{sec}</option>)}
                            </select>
                            <label className="sd-compact inline-flex items-center gap-1 text-[11px]">
                              <input type="checkbox" checked={entry.isRequired} onChange={(e) => patch(attr.id, { isRequired: e.target.checked })} /> Req
                            </label>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </details>
            );
          })}
        </div>
      )}
    </fieldset>
  );
}
