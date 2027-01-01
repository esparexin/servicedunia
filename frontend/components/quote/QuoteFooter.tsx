import Link from 'next/link';
import { resolveBusinessSettings } from '@servicedunia/contracts';
import type { SiteSettings } from '@/lib/api';

export function QuoteFooter({ settings }: { settings?: SiteSettings }) {
  const biz = resolveBusinessSettings(settings);
  const contact = [biz.whatsappDisplay, biz.email].filter(Boolean).join(' · ');

  return (
    <footer className="border-t border-[var(--brand-border)] bg-white print:hidden">
      <div className="mx-auto max-w-7xl px-3 py-4 text-xs text-[var(--brand-muted)] sm:px-6 md:py-5 lg:px-8 space-y-3">
        <div className="hidden md:flex md:items-start md:justify-between md:gap-6">
          <div className="space-y-0.5">
            <p className="text-sm font-bold text-[var(--brand-text)]">{biz.brandName}</p>
            <p>{biz.address.street}, {biz.address.city}, {biz.address.district}</p>
            {contact && <p>{contact}</p>}
          </div>
          <nav aria-label="Quote footer" className="flex flex-wrap items-center gap-4 text-xs font-medium">
            <Link href="/" className="hover:text-[var(--brand-primary)]">Home</Link>
            <Link href="/quote" className="hover:text-[var(--brand-primary)]">Store</Link>
            <Link href="/quote?view=all" className="hover:text-[var(--brand-primary)]">Products</Link>
            <Link href="/quote/history" className="hover:text-[var(--brand-primary)]">My Quotes</Link>
            <Link href="/quote/basket" className="hover:text-[var(--brand-primary)]">Quote Cart</Link>
          </nav>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 md:border-t md:border-[var(--brand-border-subtle)] md:pt-3">
          <span>&copy; {new Date().getFullYear()} {biz.brandName}. Prices shared via official quotation.</span>
          <Link href="/" className="font-semibold text-[var(--brand-primary)] hover:underline">
            Return to {biz.brandName} Home
          </Link>
        </div>
      </div>
    </footer>
  );
}
