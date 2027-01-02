'use client';

import { resolveSmartQuoteFindings, type PublicQuoteProductDto } from '@servicedunia/contracts';
import { usePublicQuoteRules } from '@/hooks/usePublicQuoteRules';

export function QuoteProductCctvLinks({ product }: { product: PublicQuoteProductDto }) {
  const { status, rules, rulesConfigured } = usePublicQuoteRules();
  const { findings } = resolveSmartQuoteFindings({
    items: [
      {
        name: product.name,
        quantity: 1,
        categorySlugs: product.categories.map((c) => c.slug),
        specifications: product.specifications,
        productRole: product.productRole,
      },
    ],
    rulesStatus: status,
    rules,
    rulesConfigured,
  });

  if (findings.length === 0) return null;

  return (
    <section
      aria-labelledby="quote-cctv-ecosystem-heading"
      className="border-t border-[var(--brand-border)] pt-4 sm:pt-5 space-y-2.5 sm:space-y-3"
    >
      <h2 id="quote-cctv-ecosystem-heading" className="text-sm font-bold text-[var(--brand-text)] sm:text-base">
        Compatibility
      </h2>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[var(--brand-muted)]">
          {findings.slice(0, 4).map((chk) => (
            <li key={chk.id} className="rounded-lg border border-[var(--brand-border)] bg-[var(--brand-bg)] p-3 space-y-0.5">
              <p className="font-semibold text-[var(--brand-text)]">{chk.title}</p>
              <p>{chk.detail}</p>
            </li>
          ))}
        </ul>
    </section>
  );
}
