'use client';

import { useRef, type KeyboardEvent } from 'react';

export interface TabOption<T extends string = string> {
  id: T;
  label: string;
  badge?: string;
}

/**
 * Accessible, single-row scrollable tablist with Arrow/Home/End keyboard navigation
 * and a non-color-only bottom indicator compliant with WCAG 1.4.1.
 */
export function TabsNav<T extends string>({
  tabs,
  activeId,
  onChange,
  ariaLabel,
  idPrefix = 'tab',
}: {
  tabs: ReadonlyArray<TabOption<T>>;
  activeId: T;
  onChange: (id: T) => void;
  ariaLabel: string;
  idPrefix?: string;
}) {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const selectByIndex = (idx: number) => {
    const target = tabs[idx];
    if (!target) return;
    onChange(target.id);
    const btn = buttonRefs.current[idx];
    btn?.focus();
    btn?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (tabs.length < 2) return;
    let nextIdx: number | null = null;
    if (event.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') nextIdx = 0;
    else if (event.key === 'End') nextIdx = tabs.length - 1;
    if (nextIdx === null) return;
    event.preventDefault();
    selectByIndex(nextIdx);
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="sd-pill-track max-w-full min-w-0 border-b border-[var(--brand-border)] gap-1 -mb-px"
    >
      {tabs.map((tab, idx) => {
        const selected = tab.id === activeId;
        return (
          <button
            key={tab.id}
            ref={(el) => { buttonRefs.current[idx] = el; }}
            id={`${idPrefix}-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => selectByIndex(idx)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={`sd-compact shrink-0 min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
              selected
                ? 'border-[var(--brand-primary)] text-[var(--brand-primary)]'
                : 'border-transparent text-[var(--brand-muted)] hover:text-[var(--brand-text)] hover:border-[var(--brand-border-strong)]'
            }`}
          >
            <span>{tab.label}</span>
            {tab.badge && (
              <span
                className={`tabular-nums text-[11px] font-semibold px-1.5 py-0.5 rounded-md ${
                  selected
                    ? 'bg-[var(--brand-primary-light)] text-[var(--brand-primary)]'
                    : 'bg-[var(--brand-surface-subtle)] text-[var(--brand-muted)]'
                }`}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
