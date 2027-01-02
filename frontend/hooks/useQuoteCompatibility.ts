import { useEffect, useMemo, useRef, useState } from 'react';
import {
  evaluateQuoteCctvCompatibility,
  evaluateSmartQuoteRules,
  type CctvCompatibilityInputItem,
  type PublicQuoteProductDto,
  type QuoteCompatibilityRuleDto,
  type SmartQuoteRuleFinding,
} from '@servicedunia/contracts';
import type { QuoteBasketItem } from '@/hooks/useQuoteBasket';
import { fetchQuoteProductBySlug, fetchQuoteProducts } from '@/lib/quote-api';
import { fetchPublicQuoteRules } from '@/lib/quote-rules-api';

/** Evaluates Smart Quote cart items against published Admin rules (with empty-DB fallback) and loads compatible picks. */
export function useQuoteCompatibility(items: QuoteBasketItem[]) {
  const slugsKey = useMemo(
    () => Array.from(new Set(items.filter((i) => i.itemType === 'catalogue' && i.productSlug !== 'unlisted').map((i) => i.productSlug))).sort().join('|'),
    [items],
  );
  const [productsBySlug, setProductsBySlug] = useState<Record<string, PublicQuoteProductDto>>({});
  const [rules, setRules] = useState<QuoteCompatibilityRuleDto[] | null>(null);
  const [candidatesByCat, setCandidatesByCat] = useState<Record<string, PublicQuoteProductDto[]>>({});
  const attemptedSlugsRef = useRef<Set<string>>(new Set());
  const attemptedCatsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const c = new AbortController();
    fetchPublicQuoteRules(c.signal)
      .then((list) => { if (!c.signal.aborted) setRules(list); })
      .catch(() => { if (!c.signal.aborted) setRules([]); });
    return () => c.abort();
  }, []);

  useEffect(() => {
    if (!slugsKey) return undefined;
    const missing = slugsKey.split('|').filter((slug) => !attemptedSlugsRef.current.has(slug));
    if (missing.length === 0) return undefined;
    const c = new AbortController();
    Promise.allSettled(missing.map((slug) => fetchQuoteProductBySlug(slug, c.signal))).then((results) => {
      if (c.signal.aborted) return;
      missing.forEach((slug) => attemptedSlugsRef.current.add(slug));
      const loaded: Record<string, PublicQuoteProductDto> = {};
      results.forEach((res, idx) => {
        if (res.status === 'fulfilled' && res.value) loaded[missing[idx]] = res.value;
      });
      if (Object.keys(loaded).length > 0) setProductsBySlug((prev) => ({ ...prev, ...loaded }));
    });
    return () => c.abort();
  }, [slugsKey]);

  const findings = useMemo<SmartQuoteRuleFinding[]>(() => {
    const inputs: CctvCompatibilityInputItem[] = items
      .filter((i) => i.itemType === 'catalogue')
      .map((item) => {
        const prod = productsBySlug[item.productSlug];
        return {
          name: item.productName,
          quantity: item.quantity,
          categorySlugs: prod?.categories.map((c) => c.slug) || [],
          specifications: prod?.specifications || null,
          productRole: prod?.productRole,
        };
      });
    if (rules && rules.length > 0) return evaluateSmartQuoteRules(inputs, rules);
    const legacy = evaluateQuoteCctvCompatibility(inputs);
    if (!legacy.hasCctvItems) return [];
    return legacy.checks.map((c) => ({
      ...c,
      requirement: c.level === 'warning' ? 'warning' : 'optional',
    }));
  }, [items, productsBySlug, rules]);

  const neededCatKey = useMemo(
    () => Array.from(new Set(findings.map((f) => f.suggestedCategorySlug).filter((s): s is string => Boolean(s)))).sort().join('|'),
    [findings],
  );

  useEffect(() => {
    if (!neededCatKey) return undefined;
    const missingCats = neededCatKey.split('|').filter((slug) => !attemptedCatsRef.current.has(slug));
    if (missingCats.length === 0) return undefined;
    const c = new AbortController();
    Promise.allSettled(missingCats.map((categorySlug) => fetchQuoteProducts({ categorySlug, limit: 2 }, c.signal))).then((results) => {
      if (c.signal.aborted) return;
      missingCats.forEach((slug) => attemptedCatsRef.current.add(slug));
      const next: Record<string, PublicQuoteProductDto[]> = {};
      results.forEach((res, idx) => {
        if (res.status === 'fulfilled' && res.value?.items) next[missingCats[idx]] = res.value.items;
      });
      if (Object.keys(next).length > 0) setCandidatesByCat((prev) => ({ ...prev, ...next }));
    });
    return () => c.abort();
  }, [neededCatKey]);

  return { findings, candidatesByCat };
}
