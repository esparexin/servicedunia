'use client';

import Link from 'next/link';
import { resolveSmartQuoteFindings, type PublicQuoteProductDto } from '@servicedunia/contracts';
import { usePublicQuoteRules } from '@/hooks/usePublicQuoteRules';

const CCTV_SUPPORT_CARDS = [
  {
    href: '/services/cctv-service',
    title: 'CCTV Installation & Repair',
    subtitle: 'On-site cabling, camera setup & service',
  },
  {
    href: '/quote?category=cctv-accessories-power-connectors',
    title: 'Cables, SMPS & Connectors',
    subtitle: 'Power supplies, BNC, RJ45 & PVC boxes',
  },
] as const;

/** Displays configured compatibility notes & side-by-side CCTV support cards on matching product pages. */
export function QuoteProductCctvLinks({ product }: { product: PublicQuoteProductDto }) {
  const { status, rules, rulesConfigured } = usePublicQuoteRules();
  const { findings, hasLegacyCctvItems } = resolveSmartQuoteFindings({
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

  if (findings.length === 0 && !hasLegacyCctvItems) return null;

  return (
    <section
      aria-labelledby="quote-cctv-ecosystem-heading"
      className="border-t border-[var(--brand-border)] pt-4 sm:pt-5 space-y-2.5 sm:space-y-3"
    >
      <h2 id="quote-cctv-ecosystem-heading" className="text-sm font-bold text-[var(--brand-text)] sm:text-base">
        Installation, Accessories &amp; Support
      </h2>
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        {CCTV_SUPPORT_CARDS.map((card) => (
          <Link
            key={card.href}
            href={card.href}
            className={[
              'group flex min-h-[52px] min-w-0 items-center justify-between gap-2 rounded-xl border',
              'border-[var(--brand-border)] bg-[var(--brand-surface)] p-3 sm:p-3.5 transition-colors',
              'hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary-light)]/40',
            ].join(' ')}
          >
            <span className="min-w-0">
              <span className="block break-words text-xs font-semibold leading-snug text-[var(--brand-primary)] group-hover:underline sm:text-sm">
                {card.title}
              </span>
              <span className="mt-0.5 hidden text-[11px] leading-snug text-[var(--brand-muted)] sm:block">
                {card.subtitle}
              </span>
            </span>
            <span aria-hidden="true" className="shrink-0 text-xs font-semibold text-[var(--brand-primary)] transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none">
              &rarr;
            </span>
          </Link>
        ))}
      </div>
      {findings.length > 0 && (
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[var(--brand-muted)]">
          {findings.slice(0, 4).map((chk) => (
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
