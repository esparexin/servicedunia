import { useState } from 'react';
import type { StoreOptions, StoreTile } from '@servicedunia/contracts';
import { Button } from '@/components/ui/Button';
import { FormInput } from '@/components/ui/FormField';
import { StateBanner } from '@/components/ui/StateBanner';
import { PaginationBar } from '@/components/ui/PaginationBar';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { commitDebouncedSearch } from '@/hooks/usePaginatedQuery';
import { fetchQuoteProducts } from '@/lib/quote-api';
import { QUOTE_CATALOGUE_PAGE_SIZE as limit } from '@/lib/quote-catalogue-state';

type Target = StoreTile['actions'][number]['target'];
interface Props {
  target: Target;
  options: StoreOptions;
  selected: string[];
  change: (ids: string[]) => void;
  single?: boolean;
}

export function StoreReferences({ target, options, selected, change, single }: Props) {
  const [query, setQuery] = useState('');
  const [selectedNames, setNames] = useState<Record<string, string>>({});
  const debounced = useDebouncedValue(query);
  const [cursor, setCursor] = useState({ debouncedQuery: '', page: 1 });
  const committed = commitDebouncedSearch(cursor, debounced);
  if (committed !== cursor) setCursor(committed);
  const { page, debouncedQuery: q } = committed;
  const active = target === 'products' && (!single || !!q);
  const search = useAsyncResource(signal => fetchQuoteProducts({ q, offset: (page - 1) * limit, limit }, signal),
    { items: [], total: 0 }, [q, page], active);
  const entries = target === 'categories' || target === 'brands' || target === 'services' ? options[target] : search.data.items;
  const matches = target === 'products' ? entries : entries.filter(item => item.name.toLowerCase().includes(q.toLowerCase()));
  const total = target === 'products' ? search.data.total : matches.length;
  const visible = target === 'products' ? matches : matches.slice((page - 1) * limit, page * limit);
  return (
    <div className="space-y-2 rounded-xl border border-[var(--brand-border)] p-3">
      <FormInput type="search" label={'Search ' + target} value={query} onChange={e => setQuery(e.target.value)} />
      {selected.map((id, i) => (
        <div key={id} className="flex items-center gap-2 rounded-lg bg-[var(--brand-primary-light)] px-2 text-xs">
          <span className="min-w-0 flex-1 truncate">{selectedNames[id] || entries.find(item => item.id === id)?.name || id}</span>
          {i > 0 && <Button variant="ghost" onClick={() => {
            const next = [...selected];
            next.splice(i, 1);
            next.splice(i - 1, 0, id);
            change(next);
          }}>Move up</Button>}
          <Button variant="ghost" onClick={() => change(selected.filter(value => value !== id))}>Remove</Button>
        </div>
      ))}
      {target === 'products' && !active ? <p className="text-xs text-[var(--brand-muted)]">Enter a product name to search.</p> :
        search.loading || query.trim() !== q ? <StateBanner tone="loading" message="Searching…" /> :
        search.error ? <StateBanner tone="error" message={search.error} /> :
        !visible.length ? <StateBanner tone="empty" message="No matches" /> :
        <div className="max-h-44 divide-y divide-[var(--brand-border)] overflow-auto">
          {visible.map(item => (
            <button key={item.id} type="button" disabled={selected.includes(item.id)}
              className="block min-h-11 w-full px-2 text-left text-sm hover:bg-[var(--brand-primary-light)] disabled:opacity-50"
              onClick={() => {
                setNames({ ...selectedNames, [item.id]: item.name });
                change(single ? [item.id] : [...selected, item.id]);
              }}>{item.name}</button>
          ))}
        </div>}
      {(target !== 'products' || active) && total > limit && <PaginationBar limit={limit} total={total} pages={Math.ceil(total / limit)} page={page}
        onPageChange={next => setCursor({ ...committed, page: next })} />}
    </div>
  );
}
