import { useEffect, useState } from 'react';
import type { QuoteCompatibilityRuleDto } from '@servicedunia/contracts';
import { fetchPublicQuoteRules } from '@/lib/quote-rules-api';

export interface PublicQuoteRulesState {
  status: 'loading' | 'ready' | 'error';
  rules: QuoteCompatibilityRuleDto[];
  rulesConfigured: boolean;
}

/** Shared hook fetching live Smart Quote rules and explicit initialization state without fallback spoofing. */
export function usePublicQuoteRules(): PublicQuoteRulesState {
  const [state, setState] = useState<PublicQuoteRulesState>({
    status: 'loading',
    rules: [],
    rulesConfigured: false,
  });

  useEffect(() => {
    const c = new AbortController();
    fetchPublicQuoteRules(c.signal)
      .then((res) => {
        if (!c.signal.aborted) {
          setState({ status: 'ready', rules: res.items, rulesConfigured: res.rulesConfigured });
        }
      })
      .catch(() => {
        if (!c.signal.aborted) {
          setState({ status: 'error', rules: [], rulesConfigured: true });
        }
      });
    return () => c.abort();
  }, []);

  return state;
}
