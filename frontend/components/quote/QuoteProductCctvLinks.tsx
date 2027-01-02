'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  evaluateQuoteCctvCompatibility,
  evaluateSmartQuoteRules,
  type PublicQuoteProductDto,
  type QuoteCompatibilityRuleDto,
} from '@servicedunia/contracts';
import { fetchPublicQuoteRules } from '@/lib/quote-rules-api';

/** Displays configured compatibility notes & service links on hardware product pages. */
export function QuoteProductCctvLinks({ product }: { product: PublicQuoteProductDto }) {
  const [rules, setRules] = useState<QuoteCompatibilityRuleDto[] | null>(null);

  useEffect(() => {
    const c = new AbortController();
    fetchPublicQuoteRules(c.signal)
      .then((list) => { if (!c.signal.aborted) setRules(list); })
      .catch(() => { if (!c.signal.aborted) setRules([]); });
    return () => c.abort();
  }, []);

  const inputItem = {
    name: product.name,
    quantity: 1,
    categorySlugs: product.categories.map((c) => c.slug),
    specifications: product.specifications,
    productRole: product.productRole,
  };
  const ruleFindings = rules && rules.length > 0 ? evaluateSmartQuoteRules([inputItem], rules) : [];
  const legacy = ruleFindings.length === 0 ? evaluateQuoteCctvCompatibility([inputItem]) : null;
  const checks = ruleFindings.length > 0 ? ruleFindings : (legacy?.checks || []);

  if (checks.length === 0 && !legacy?.hasCctvItems) return null;

  return (
    <section
      aria-labelledby="quote-cctv-ecosystem-heading"
      className="border-t border-[var(--brand-border)] pt-5 space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="quote-cctv-ecosystem-heading" className="text-sm font-bold text-[var(--brand-text)] sm:text-base">
          Installation, Accessories &amp; Support
        </h2>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold">
          <Link href="/services/cctv-service" className="text-[var(--brand-primary)] hover:underline">
            CCTV Installation &amp; Repair &rarr;
          </Link>
          <Link href="/quote?category=cctv-accessories-power-connectors" className="text-[var(--brand-primary)] hover:underline">
            Cables, SMPS &amp; Connectors &rarr;
          </Link>
        </div>
      </div>
      {checks.length > 0 && (
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[var(--brand-muted)]">
          {checks.slice(0, 4).map((chk) => (
            <li key={chk.id} className="rounded-lg border border-[var(--brand-border)] bg-[var(--brand-bg)] p-3 space-y-0.5">
              <p className="font-semibold text-[var(--brand-text)]">{chk.title}</p>
              <p>{chk.detail}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
