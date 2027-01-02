import Link from 'next/link';
import { resolveBusinessSettings } from '@servicedunia/contracts';
import type { SiteSettings } from '@/lib/api';

export function QuoteFooter({ settings }: { settings?: SiteSettings }) {
  const biz = resolveBusinessSettings(settings);
  const contact = [biz.whatsappDisplay, biz.email].filter(Boolean).join(' · ');

  return (
    <footer className="border-t border-[var(--brand-border)] bg-white print:hidden">
      <div className="mx-auto max-w-7xl px-3 py-3 text-xs text-[var(--brand-muted)] sm:px-6 md:space-y-3 md:py-4 lg:px-8">
        <div className="hidden md:flex md:items-start md:justify-between md:gap-6">
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-[var(--brand-text)]">{biz.brandName}</p>
            <p>{biz.address.street}, {biz.address.city}, {biz.address.district}</p>
            {contact && <p>{contact}</p>}
          </div>
          <nav aria-label="Quote footer" className="flex flex-wrap items-center gap-4 text-sm">
            <Link href="/" className="inline-flex min-h-[40px] items-center hover:text-[var(--brand-primary)]">Home</Link>
            <Link href="/quote" className="inline-flex min-h-[40px] items-center hover:text-[var(--brand-primary)]">Catalogue</Link>
            <Link href="/quote?view=all" className="inline-flex min-h-[40px] items-center hover:text-[var(--brand-primary)]">Products</Link>
            <Link href="/quote/history" className="inline-flex min-h-[40px] items-center hover:text-[var(--brand-primary)]">Quotation History</Link>
            <Link href="/quote/basket" className="inline-flex min-h-[40px] items-center hover:text-[var(--brand-primary)]">Quote Cart</Link>
          </nav>
        </div>

        <div className="flex items-center justify-between gap-2 md:border-t md:border-[var(--brand-border-subtle)] md:pt-3">
          <span className="truncate">
            &copy; {new Date().getFullYear()} {biz.brandName}
            <span className="hidden md:inline">. Quotation requests are mutually confirmed by buyer and seller.</span>
          </span>
          <Link href="/" className="shrink-0 font-medium text-[var(--brand-muted)] hover:text-[var(--brand-primary)]">
            {biz.brandName}
          </Link>
        </div>
      </div>
    </footer>
  );
}
