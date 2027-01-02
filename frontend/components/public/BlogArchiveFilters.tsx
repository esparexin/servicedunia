'use client';

import { DEFAULT_SYMPTOM_CATALOG, OS_PLATFORM_LABELS } from '@servicedunia/contracts';
import type { Brand } from '@/lib/api';

const SELECT_CLASS =
  'min-h-[44px] py-2 text-sm text-[var(--brand-text)] bg-transparent border-b border-[var(--brand-border-strong)] md:border-b-0 focus:outline-none';

export function BlogArchiveFilters({
  topicLabels,
  brands = [],
  selectedTopic,
  selectedOs,
  selectedBrand,
  selectedSymptom,
  query,
  onTopicChange,
  onOsChange,
  onBrandChange,
  onSymptomChange,
  onQueryChange,
}: {
  topicLabels: Record<string, string>;
  brands?: Brand[];
  selectedTopic: string;
  selectedOs: string;
  selectedBrand: string;
  selectedSymptom: string;
  query: string;
  onTopicChange: (value: string) => void;
  onOsChange: (value: string) => void;
  onBrandChange: (value: string) => void;
  onSymptomChange: (value: string) => void;
  onQueryChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 md:pb-1">
      <label htmlFor="archive-topic-filter" className="visually-hidden">Filter by topic</label>
      <select id="archive-topic-filter" value={selectedTopic} onChange={(e) => onTopicChange(e.target.value)} className={SELECT_CLASS}>
        <option value="">All Topics</option>
        {Object.entries(topicLabels).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
      </select>

      <label htmlFor="archive-os-filter" className="visually-hidden">Filter by operating system</label>
      <select id="archive-os-filter" value={selectedOs} onChange={(e) => onOsChange(e.target.value)} className={SELECT_CLASS}>
        <option value="">All Systems</option>
        {Object.entries(OS_PLATFORM_LABELS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
      </select>

      {brands.length > 0 && (
        <>
          <label htmlFor="archive-brand-filter" className="visually-hidden">Filter by brand</label>
          <select id="archive-brand-filter" value={selectedBrand} onChange={(e) => onBrandChange(e.target.value)} className={SELECT_CLASS}>
            <option value="">All Brands</option>
            {brands.map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}
          </select>
        </>
      )}

      <label htmlFor="archive-symptom-filter" className="visually-hidden">Filter by symptom</label>
      <select id="archive-symptom-filter" value={selectedSymptom} onChange={(e) => onSymptomChange(e.target.value)} className={SELECT_CLASS}>
        <option value="">All Symptoms</option>
        {DEFAULT_SYMPTOM_CATALOG.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
      </select>

      <search className="relative w-full sm:w-56 flex items-center gap-1 border-b border-[var(--brand-border-strong)] md:border-b-0 focus-within:border-[var(--brand-primary)]">
        <label htmlFor="archive-guide-filter" className="visually-hidden">Search repair guides</label>
        <input
          id="archive-guide-filter"
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Search symptoms, brands, models..."
          className="w-full min-h-[44px] py-2 text-sm text-[var(--brand-text)] placeholder:text-[var(--brand-muted)] bg-transparent focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => onQueryChange('')}
            aria-label="Clear search"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-xs font-medium text-[var(--brand-muted)] hover:text-[var(--brand-text)] shrink-0"
          >
            Clear
          </button>
        )}
      </search>
    </div>
  );
}
