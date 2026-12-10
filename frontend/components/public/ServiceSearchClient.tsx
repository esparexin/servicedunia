'use client';

import { useState } from 'react';
import { getServices, type Service } from '@/lib/api';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { SearchFilterBar } from '@/components/ui/SearchFilterBar';
import { ServiceCardGrid } from '@/components/public/ServiceCardGrid';

export function ServiceSearchClient() {
  const [query, setQuery] = useState('');
  const debounced = useDebouncedValue(query.trim(), 250);

  const { data: results, loading } = useAsyncResource(
    () => getServices(`q=${encodeURIComponent(debounced)}&includeArchived=true`).then((res) => res.data),
    [] as Service[],
    [debounced],
    Boolean(debounced),
  );

  return (
    <div className="space-y-4">
      <SearchFilterBar
        query={query}
        onQueryChange={setQuery}
        placeholder="Search repair services & published archives..."
        searchLabel="Search repair services"
      />
      {debounced && (
        loading ? (
          <p role="status" className="text-sm text-blue-700 font-semibold">Searching services...</p>
        ) : (
          <ServiceCardGrid services={results} />
        )
      )}
    </div>
  );
}
